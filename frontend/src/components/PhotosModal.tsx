import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { photosApi } from '../api';
import { useToast } from './Toast';
import Modal, { ConfirmDialog } from './Modal';
import { ErrorState, Loading } from './ui';
import { CameraIcon, ChevronLeftIcon, TrashIcon } from './Icons';
import { formatDate, formatDateTime } from '../utils/format';
import { shrinkImage } from '../utils/image';
import type { Appointment, AppointmentPhoto, FotoTipo } from '../types';

interface PhotosModalProps {
  appointment: Appointment | null;
  onClose: () => void;
}

const GROUPS: { tipo: FotoTipo; label: string; empty: string }[] = [
  { tipo: 'ANTES', label: 'Antes', empty: 'Nenhuma foto de antes.' },
  { tipo: 'DEPOIS', label: 'Depois', empty: 'Nenhuma foto de depois.' },
];

/** Fotos de antes e depois de um atendimento. São imagens da cliente: não registre em console. */
export default function PhotosModal({ appointment, onClose }: PhotosModalProps) {
  const notify = useToast();
  const [photos, setPhotos] = useState<AppointmentPhoto[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [uploading, setUploading] = useState<FotoTipo | null>(null);
  const [viewing, setViewing] = useState<AppointmentPhoto | null>(null);
  const [toRemove, setToRemove] = useState<AppointmentPhoto | null>(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    if (!appointment) return;
    setError(null);
    try {
      setPhotos(await photosApi.list(appointment.id));
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [appointment]);

  useEffect(() => {
    setPhotos(null);
    setViewing(null);
    load();
  }, [load]);

  async function upload(tipo: FotoTipo, e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (!appointment || files.length === 0) return;
    setUploading(tipo);
    try {
      for (const file of files) {
        const blob = await shrinkImage(file);
        await photosApi.upload(appointment.id, blob, tipo);
      }
      notify(files.length === 1 ? 'Foto adicionada!' : `${files.length} fotos adicionadas!`);
      await load();
    } catch (err) {
      notify((err as Error).message, 'error');
      await load();
    } finally {
      setUploading(null);
    }
  }

  async function remove() {
    if (!toRemove) return;
    setRemoving(true);
    try {
      await photosApi.remove(toRemove.id);
      notify('Foto apagada.');
      if (viewing?.id === toRemove.id) setViewing(null);
      setToRemove(null);
      await load();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setRemoving(false);
    }
  }

  const untyped = (photos ?? []).filter((p) => !p.tipo);
  const title = appointment
    ? `Fotos · ${appointment.cliente?.name ?? 'Cliente'} · ${formatDate(appointment.date)}`
    : 'Fotos';

  const thumb = (p: AppointmentPhoto) => (
    <div key={p.id} className="photo-thumb">
      <button type="button" className="photo-open" onClick={() => setViewing(p)} aria-label="Ampliar foto">
        <img src={photosApi.fileUrl(p.id)} alt={p.descricao ?? 'Foto do atendimento'} loading="lazy" />
      </button>
      <button
        type="button"
        className="icon-btn icon-btn-danger photo-remove"
        onClick={() => setToRemove(p)}
        aria-label="Apagar foto"
        title="Apagar foto"
      >
        <TrashIcon />
      </button>
    </div>
  );

  return (
    <>
      <Modal open={!!appointment} title={title} onClose={onClose} size="lg">
        {error ? (
          <ErrorState error={error} onRetry={load} />
        ) : !photos ? (
          <Loading />
        ) : viewing ? (
          <div className="photo-viewer">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewing(null)}>
              <ChevronLeftIcon /> Voltar
            </button>
            <img src={photosApi.fileUrl(viewing.id)} alt={viewing.descricao ?? 'Foto do atendimento'} />
            <p className="muted small">
              {viewing.tipo === 'ANTES' ? 'Antes' : viewing.tipo === 'DEPOIS' ? 'Depois' : 'Foto'}
              {viewing.createdAt && <> · enviada em {formatDateTime(viewing.createdAt)}</>}
              {viewing.descricao && <> · {viewing.descricao}</>}
            </p>
          </div>
        ) : (
          <div className="photo-groups">
            {GROUPS.map((g) => {
              const list = photos.filter((p) => p.tipo === g.tipo);
              return (
                <section key={g.tipo} className="photo-group">
                  <div className="photo-group-head">
                    <h3>{g.label}</h3>
                    <label className={`btn btn-ghost btn-sm${uploading ? ' is-disabled' : ''}`}>
                      <CameraIcon /> {uploading === g.tipo ? 'Enviando…' : 'Adicionar'}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        disabled={!!uploading}
                        onChange={(e) => upload(g.tipo, e)}
                      />
                    </label>
                  </div>
                  {list.length === 0 ? (
                    <p className="muted small photo-empty">{g.empty}</p>
                  ) : (
                    <div className="photo-grid">{list.map(thumb)}</div>
                  )}
                </section>
              );
            })}
            {untyped.length > 0 && (
              <section className="photo-group photo-group-full">
                <div className="photo-group-head">
                  <h3>Outras fotos</h3>
                </div>
                <div className="photo-grid">{untyped.map(thumb)}</div>
              </section>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toRemove}
        title="Apagar foto"
        message="A foto será apagada de vez. Essa ação não pode ser desfeita."
        confirmLabel="Apagar"
        danger
        busy={removing}
        onConfirm={remove}
        onClose={() => setToRemove(null)}
      />
    </>
  );
}
