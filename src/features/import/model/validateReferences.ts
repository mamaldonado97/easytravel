import type { ItineraryStop, StopKind, TravelMode, Trip } from '../../../domain/trip';
import {
  ACCOMMODATION_ID,
  ARRIVAL_AIRPORT_ID,
  DEPARTURE_AIRPORT_ID,
  ID_NUMBER_DIGITS,
  PLACE_ID_PREFIX,
  RESTAURANT_ID_PREFIX,
  stopKindEnum,
  TRANSPORT_ID_PREFIX,
  TRIP_ANCHOR_IDS,
  type SectionName,
} from '../../../schema';
import { es } from '../../../shared/i18n';
import { createIssue, type ValidationIssue } from './validationIssue';

const { messages, expected } = es.importValidation;

interface IdentifiedRows {
  readonly sectionName: SectionName;
  readonly prefix: string;
  readonly ids: readonly string[];
}

function formatId(prefix: string, idNumber: number): string {
  return `${prefix}${String(idNumber).padStart(ID_NUMBER_DIGITS, '0')}`;
}

function checkIdSequence({ sectionName, prefix, ids }: IdentifiedRows): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seenIds = new Set<string>();
  ids.forEach((id, index) => {
    if (seenIds.has(id)) {
      issues.push(
        createIssue({
          code: 'DUPLICATE_ID',
          section: sectionName,
          rowNumber: index + 1,
          column: 'id',
          receivedValue: id,
          message: messages.duplicateId(id),
        }),
      );
    }
    seenIds.add(id);
  });
  const highestNumber = Math.max(0, ...ids.map((id) => Number(id.slice(prefix.length))));
  for (let idNumber = 1; idNumber <= highestNumber; idNumber += 1) {
    const missingId = formatId(prefix, idNumber);
    if (!seenIds.has(missingId)) {
      issues.push(
        createIssue({
          code: 'ID_SEQUENCE_GAP',
          section: sectionName,
          column: 'id',
          expectedDescription: missingId,
          message: messages.idSequenceGap(missingId),
        }),
      );
    }
  }
  return issues;
}

interface ReferenceIndex {
  readonly placeIds: ReadonlySet<string>;
  readonly indoorPlaceIds: ReadonlySet<string>;
  readonly restaurantIds: ReadonlySet<string>;
  readonly transportIds: ReadonlySet<string>;
}

function buildReferenceIndex(trip: Trip): ReferenceIndex {
  return {
    placeIds: new Set(trip.places.map((place) => place.id)),
    indoorPlaceIds: new Set(trip.places.filter((place) => place.isIndoor).map((place) => place.id)),
    restaurantIds: new Set(trip.restaurants.map((restaurant) => restaurant.id)),
    transportIds: new Set(trip.transportOptions.map((option) => option.id)),
  };
}

/** The section an id points to, judging by its prefix; `undefined` for trip anchors. */
function getTargetSection(id: string): SectionName | undefined {
  if (id.startsWith(PLACE_ID_PREFIX)) {
    return 'lugares';
  }
  if (id.startsWith(RESTAURANT_ID_PREFIX)) {
    return 'restaurantes';
  }
  return id.startsWith(TRANSPORT_ID_PREFIX) ? 'transporte' : undefined;
}

function doesIdExist(index: ReferenceIndex, id: string): boolean {
  const targetSection = getTargetSection(id);
  if (targetSection === 'lugares') {
    return index.placeIds.has(id);
  }
  if (targetSection === 'restaurantes') {
    return index.restaurantIds.has(id);
  }
  if (targetSection === 'transporte') {
    return index.transportIds.has(id);
  }
  return (TRIP_ANCHOR_IDS as readonly string[]).includes(id);
}

interface ReferenceToCheck {
  readonly id: string;
  readonly section: SectionName;
  readonly rowNumber: number;
  readonly column: string;
}

function checkReferenceExists(index: ReferenceIndex, reference: ReferenceToCheck) {
  if (doesIdExist(index, reference.id)) {
    return [];
  }
  const targetSection = getTargetSection(reference.id) ?? 'viaje';
  return [
    createIssue({
      code: 'REFERENCE_NOT_FOUND',
      section: reference.section,
      rowNumber: reference.rowNumber,
      column: reference.column,
      receivedValue: reference.id,
      message: messages.referenceNotFound(reference.id, targetSection),
    }),
  ];
}

/** The id an anchored stop points at; by car one arrives at and leaves from the accommodation. */
const ANCHOR_ID_BY_STOP_KIND: Readonly<
  Record<TravelMode, Readonly<Record<'arrival' | 'departure' | 'accommodation', string>>>
> = {
  flight: {
    arrival: ARRIVAL_AIRPORT_ID,
    departure: DEPARTURE_AIRPORT_ID,
    accommodation: ACCOMMODATION_ID,
  },
  car: { arrival: ACCOMMODATION_ID, departure: ACCOMMODATION_ID, accommodation: ACCOMMODATION_ID },
};

function getExpectedReferenceDescription(kind: StopKind, travelMode: TravelMode): string {
  if (kind === 'activity') {
    return es.formats.placeId;
  }
  return kind === 'meal' ? es.formats.restaurantId : ANCHOR_ID_BY_STOP_KIND[travelMode][kind];
}

function isExpectedReference(stop: ItineraryStop, travelMode: TravelMode): boolean {
  if (stop.kind === 'activity') {
    return getTargetSection(stop.refId) === 'lugares';
  }
  if (stop.kind === 'meal') {
    return getTargetSection(stop.refId) === 'restaurantes';
  }
  return stop.refId === ANCHOR_ID_BY_STOP_KIND[travelMode][stop.kind];
}

function checkStopReferenceKind(
  stop: ItineraryStop,
  rowNumber: number,
  travelMode: TravelMode,
): ValidationIssue[] {
  const location = { section: 'itinerario' as const, rowNumber };
  const issues: ValidationIssue[] = [];
  const expectedDescription = getExpectedReferenceDescription(stop.kind, travelMode);
  if (!isExpectedReference(stop, travelMode)) {
    issues.push(
      createIssue({
        ...location,
        code: 'REFERENCE_TYPE_MISMATCH',
        column: 'ref_id',
        receivedValue: stop.refId,
        expectedDescription,
        message: messages.stopReferenceKindMismatch(
          stopKindEnum.format.serialize(stop.kind),
          expectedDescription,
        ),
      }),
    );
  }
  const isMeal = stop.kind === 'meal';
  if (isMeal && stop.mealOptionIds.length > 0 && !stop.mealOptionIds.includes(stop.refId)) {
    issues.push(
      createIssue({
        ...location,
        code: 'REFERENCE_TYPE_MISMATCH',
        column: 'ref_id',
        receivedValue: stop.refId,
        message: messages.mainOptionNotInOptions(stop.refId),
      }),
    );
  }
  if (!isMeal && stop.mealOptionIds.length > 0) {
    issues.push(
      createIssue({
        ...location,
        code: 'REFERENCE_TYPE_MISMATCH',
        column: 'opciones_ids',
        receivedValue: stop.mealOptionIds.join(';'),
        message: messages.optionsOnNonMealStop,
      }),
    );
  }
  return issues;
}

function checkRainPlan(index: ReferenceIndex, stop: ItineraryStop, rowNumber: number) {
  const rainPlanPlaceId = stop.rainPlanPlaceId;
  if (rainPlanPlaceId === undefined) {
    return [];
  }
  const reference = {
    id: rainPlanPlaceId,
    section: 'itinerario',
    rowNumber,
    column: 'plan_b_ref_id',
  } as const;
  const missing = checkReferenceExists(index, reference);
  if (missing.length > 0 || index.indoorPlaceIds.has(rainPlanPlaceId)) {
    return missing;
  }
  return [
    createIssue({
      code: 'PLAN_B_NOT_COVERED',
      section: 'itinerario',
      rowNumber,
      column: 'plan_b_ref_id',
      receivedValue: rainPlanPlaceId,
      expectedDescription: expected.indoorPlace,
      message: messages.planBNotCovered(rainPlanPlaceId),
    }),
  ];
}

function checkItineraryReferences(index: ReferenceIndex, trip: Trip): ValidationIssue[] {
  return trip.itinerary.flatMap((stop, stopIndex) => {
    const rowNumber = stopIndex + 1;
    const location = { section: 'itinerario', rowNumber } as const;
    const optionIssues = stop.mealOptionIds.flatMap((optionId) =>
      checkReferenceExists(index, { ...location, id: optionId, column: 'opciones_ids' }),
    );
    const mainReferenceIssues = checkReferenceExists(index, {
      ...location,
      id: stop.refId,
      column: 'ref_id',
    });
    return [
      ...mainReferenceIssues,
      ...(mainReferenceIssues.length === 0
        ? checkStopReferenceKind(stop, rowNumber, trip.overview.travel.mode)
        : []),
      ...optionIssues,
      ...checkRainPlan(index, stop, rowNumber),
    ];
  });
}

/**
 * Layer 4. Ids are well sequenced and unique, and every reference between
 * sections points at something that exists and is of the right kind.
 */
export function validateReferences(trip: Trip): ValidationIssue[] {
  const index = buildReferenceIndex(trip);
  const guideIssues = trip.guideSections.flatMap((section, sectionIndex) =>
    checkReferenceExists(index, {
      id: section.placeId,
      section: 'guia',
      rowNumber: sectionIndex + 1,
      column: 'lugar_id',
    }),
  );
  const noticeIssues = trip.notices.flatMap((notice, noticeIndex) =>
    notice.refId === undefined
      ? []
      : checkReferenceExists(index, {
          id: notice.refId,
          section: 'avisos',
          rowNumber: noticeIndex + 1,
          column: 'ref_id',
        }),
  );
  return [
    ...checkIdSequence({
      sectionName: 'lugares',
      prefix: PLACE_ID_PREFIX,
      ids: trip.places.map((place) => place.id),
    }),
    ...checkIdSequence({
      sectionName: 'restaurantes',
      prefix: RESTAURANT_ID_PREFIX,
      ids: trip.restaurants.map((restaurant) => restaurant.id),
    }),
    ...checkIdSequence({
      sectionName: 'transporte',
      prefix: TRANSPORT_ID_PREFIX,
      ids: trip.transportOptions.map((option) => option.id),
    }),
    ...guideIssues,
    ...checkItineraryReferences(index, trip),
    ...noticeIssues,
  ];
}
