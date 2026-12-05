# Deploy na Oracle Cloud (Always Free) + Cloudflare

Arquitetura:

```
Navegador ──HTTPS──> Cloudflare (Access: login por e-mail) ──túnel──> VM Oracle
                                                                     ├─ cloudflared
                                                                     ├─ frontend (nginx) ──/api──> backend (Spring)
                                                                     └─ ./data  (stelima.db + uploads)
```

- **Nenhuma porta aberta na VM.** O `cloudflared` cria uma conexão de saída até a Cloudflare, e o HTTPS é automático.
- **O app não tem login próprio**, então o **Cloudflare Access** fica na frente: só entra quem tem um e-mail autorizado (recebe um código por e-mail). Não pule essa etapa, porque sem ela os dados das clientes ficam públicos.

O que você precisa:
- Conta na Oracle Cloud (pede cartão só para verificação).
- Conta grátis na Cloudflare.
- **Um domínio** apontado para a Cloudflare. O túnel com Access exige domínio próprio. Um `.com.br` no registro.br custa em torno de R$ 40 por ano; um `.com` no Cloudflare Registrar sai a preço de custo. Este é o único custo.
- O código num repositório git que a VM consiga clonar (GitHub privado serve).

---

## 1. Criar a VM na Oracle

1. Console da Oracle > **Compute > Instances > Create instance**.
2. **Image**: Canonical Ubuntu 24.04.
3. **Shape**: `VM.Standard.A1.Flex` (Ampere/ARM), com **2 OCPU e 12 GB** (fica bem dentro do limite grátis de 4 OCPU / 24 GB).
   - Se der erro "Out of capacity", tente outro *Availability Domain* ou tente de novo mais tarde.
   - Em último caso, use `VM.Standard.E2.1.Micro` (x86, 1 GB). O swap criado pelo script ajuda, mas o build fica lento.
4. **SSH keys**: baixe a chave privada (ou envie a sua).
5. Boot volume: o padrão (~47 GB) já serve.
6. Crie a VM e anote o **IP público**.

Não é preciso abrir portas na *Security List* além da 22 (SSH), que já vem aberta.

```powershell
ssh -i C:\caminho\da\chave.key ubuntu@IP_DA_VM
```

## 2. Preparar a VM

Na VM:

```bash
git clone https://github.com/Andre-Rafael/studio_stelima.git   # se for privado, use um token ou deploy key
cd studio_stelima
sudo bash deploy/setup-vm.sh
exit   # saia e entre de novo no SSH para o grupo docker valer
```

O script instala Docker, sqlite3 e 2 GB de swap, ativa as atualizações de segurança automáticas e agenda o **backup diário às 03:00**.

## 3. Criar o túnel na Cloudflare

1. Adicione seu domínio à Cloudflare (troque os nameservers no registro.br ou onde comprou).
2. **Zero Trust** (one.dash.cloudflare.com) > **Networks > Tunnels > Create a tunnel** > *Cloudflared*. Dê o nome `stelima`.
3. Na tela de instalação, escolha **Docker** e copie só o **token** (o texto longo depois de `--token`).
4. Em **Public Hostname**, adicione:
   - Subdomain: `studio` (por exemplo), Domain: `seudominio.com.br`
   - Service: **HTTP** e URL **`frontend:80`**

Na VM:

```bash
cd ~/studio_stelima
cp .env.example .env
nano .env          # cole o TUNNEL_TOKEN
```

## 4. Proteger com Cloudflare Access (obrigatório)

Zero Trust > **Access > Applications > Add an application > Self-hosted**:
- Application domain: `studio.seudominio.com.br`
- Policy: **Allow**, com Include > **Emails**: os e-mails de quem pode usar o sistema.
- Login method: **One-time PIN** (código por e-mail, sem senha para gerenciar).

O plano gratuito permite até 50 usuários.

## 5. Subir

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml logs -f
```

O primeiro build demora alguns minutos (Maven + npm). Depois disso, acesse `https://studio.seudominio.com.br`.

## 6. Levar os dados que você já tem no PC (opcional)

No **Windows**, com o compose local parado (`docker compose down`), exporte o volume. Confira o nome com `docker volume ls`; normalmente é `studio_stelima_stelima-data`.

```powershell
docker run --rm -v studio_stelima_stelima-data:/d -v ${PWD}:/out alpine tar czf /out/stelima-data.tar.gz -C /d .
```

```powershell
scp -i C:\caminho\da\chave.key stelima-data.tar.gz ubuntu@IP_DA_VM:~/
```

Na **VM**, antes do primeiro `up` (ou com o app parado):

```bash
cd ~/studio_stelima
docker compose -f docker-compose.prod.yml down
tar xzf ~/stelima-data.tar.gz -C data/
docker compose -f docker-compose.prod.yml up -d
```

## Dia a dia

| Tarefa | Comando (na VM, dentro de `~/studio_stelima`) |
| --- | --- |
| Atualizar para o código novo | `deploy/update.sh` (faz backup, `git pull` e rebuild) |
| Ver logs | `docker compose -f docker-compose.prod.yml logs -f backend` |
| Status | `docker compose -f docker-compose.prod.yml ps` |
| Backup manual | `sudo deploy/backup.sh` |
| Log dos backups | `cat /var/log/stelima-backup.log` |

### Restaurar um backup

```bash
docker compose -f docker-compose.prod.yml stop backend
mkdir /tmp/restore && tar xzf backups/stelima_AAAA-MM-DD_HHMM.tar.gz -C /tmp/restore
cp /tmp/restore/stelima.db data/stelima.db
rm -rf data/uploads && cp -a /tmp/restore/uploads data/uploads
docker compose -f docker-compose.prod.yml start backend
```

### Backup fora da VM (recomendado)

Os backups em `./backups` somem junto se a VM for perdida. Copie-os periodicamente para fora, por exemplo puxando para o seu PC:

```powershell
scp -i C:\caminho\da\chave.key "ubuntu@IP_DA_VM:~/studio_stelima/backups/*.tar.gz" C:\Backups\stelima\
```

Outra opção é `rclone` na VM enviando para Google Drive ou Backblaze B2.

## Avisos

- A Oracle pode **recuperar instâncias Always Free ociosas** (CPU muito baixa por 7 dias). Converter a conta para *Pay As You Go* evita isso, e você continua sem pagar enquanto ficar dentro dos limites grátis. Configure um *budget alert* de R$ 1 para ter certeza.
- Os limites dos planos gratuitos mudam. Confira as páginas da Oracle e da Cloudflare.
