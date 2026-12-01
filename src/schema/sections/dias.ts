import type { TripDay } from '../../domain/trip';
import { weekdayEnum } from '../enums';
import { booleanFormat, isoDateFormat, textFormat, timeOfDayFormat } from '../formats';
import { defineSection, optionalColumn, requiredColumn } from '../sectionDefinition';

export const diasSection = defineSection({
  sectionName: 'dias',
  minimumRowCount: 1,
  columns: {
    fecha: requiredColumn(isoDateFormat),
    dia_semana: requiredColumn(weekdayEnum.format),
    festivo: requiredColumn(booleanFormat),
    eventos: optionalColumn(textFormat),
    // Empty only where the sun does not rise or set that day (polar night or day).
    amanecer: optionalColumn(timeOfDayFormat),
    atardecer: optionalColumn(timeOfDayFormat),
    notas: optionalColumn(textFormat),
  },
  toDomain: (row): TripDay => ({
    date: row.fecha,
    weekday: row.dia_semana,
    isHoliday: row.festivo,
    events: row.eventos,
    sunrise: row.amanecer,
    sunset: row.atardecer,
    notes: row.notas,
  }),
  toParsedRow: (day) => ({
    fecha: day.date,
    dia_semana: day.weekday,
    festivo: day.isHoliday,
    eventos: day.events,
    amanecer: day.sunrise,
    atardecer: day.sunset,
    notas: day.notes,
  }),
});
