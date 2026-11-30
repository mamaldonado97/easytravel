import { useId, useState, type SubmitEvent } from 'react';
import type { Booking } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import styles from './reservations.module.css';

interface BookingEditorProps {
  readonly title: string;
  readonly booking: Booking;
  /** "Listo" right after marking it; "Guardar" when changing it later. */
  readonly finishLabel: string;
  /** "Deshacer" right after marking it; "Cancelar" when changing it later. */
  readonly secondaryLabel: string;
  readonly onFinish: (booking: Booking) => void;
  readonly onSecondary: () => void;
}

/** Empty text means "not given", so it is stored as nothing. */
function toOptionalText(text: string): string | undefined {
  const trimmed = text.trim();
  return trimmed === '' ? undefined : trimmed;
}

/** The optional time and note of a booking, inside its card. */
export function BookingEditor(props: BookingEditorProps) {
  const [time, setTime] = useState(props.booking.time ?? '');
  const [note, setNote] = useState(props.booking.note ?? '');
  const timeId = useId();
  const noteId = useId();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    props.onFinish({ time: toOptionalText(time), note: toOptionalText(note) });
  }

  return (
    <form
      className={styles.editor}
      onSubmit={submit}
      aria-label={es.reservations.editorLabel(props.title)}
    >
      <div className={styles.editorFields}>
        <label htmlFor={timeId} className={styles.field}>
          <span className={styles.fieldLabel}>{es.reservations.timeLabel}</span>
          <input
            id={timeId}
            className={styles.input}
            type="time"
            value={time}
            onChange={(event) => {
              setTime(event.target.value);
            }}
          />
        </label>
        <label htmlFor={noteId} className={styles.field}>
          <span className={styles.fieldLabel}>{es.reservations.noteLabel}</span>
          <input
            id={noteId}
            className={styles.input}
            type="text"
            placeholder={es.reservations.notePlaceholder}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
            }}
          />
        </label>
      </div>
      <div className={styles.actions}>
        <Button type="submit">{props.finishLabel}</Button>
        <Button variant="ghost" onClick={props.onSecondary}>
          {props.secondaryLabel}
        </Button>
      </div>
    </form>
  );
}
