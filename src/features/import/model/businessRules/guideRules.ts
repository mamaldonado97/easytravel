import type { Trip } from '../../../../domain/trip';
import {
  GUIDE_SECTION_TOPICS_IN_ORDER,
  GUIDE_SECTIONS_PER_PLACE,
  guideSectionTopicEnum,
} from '../../../../schema';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';

const { messages, expected } = es.importValidation;

export const GUIDE_TEXT_MINIMUM_WORDS = 60;
export const GUIDE_TEXT_MAXIMUM_WORDS = 120;

/** Counts words as runs of non-space characters. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => word !== '').length;
}

function checkPlacesHaveFullGuide(trip: Trip): ValidationIssue[] {
  const visitedPlaceIds = new Set(
    trip.itinerary.filter((stop) => stop.kind === 'activity').map((stop) => stop.refId),
  );
  return [...visitedPlaceIds].flatMap((placeId) => {
    const orders = trip.guideSections
      .filter((section) => section.placeId === placeId)
      .map((section) => section.order);
    const isComplete =
      orders.length === GUIDE_SECTIONS_PER_PLACE &&
      new Set(orders).size === GUIDE_SECTIONS_PER_PLACE;
    if (isComplete) {
      return [];
    }
    return [
      createIssue({
        code: 'GUIDE_SECTIONS_INCOMPLETE',
        section: 'guia',
        column: 'lugar_id',
        receivedValue: placeId,
        expectedDescription: expected.guideOrders,
        message: messages.guideSectionsIncomplete(placeId, orders),
      }),
    ];
  });
}

function checkGuideRows(trip: Trip): ValidationIssue[] {
  return trip.guideSections.flatMap((section, index) => {
    const location = { section: 'guia', rowNumber: index + 1 } as const;
    const issues: ValidationIssue[] = [];
    const expectedTopic = GUIDE_SECTION_TOPICS_IN_ORDER[section.order - 1];
    if (expectedTopic !== undefined && expectedTopic !== section.topic) {
      const expectedTitle = guideSectionTopicEnum.format.serialize(expectedTopic);
      issues.push(
        createIssue({
          ...location,
          code: 'GUIDE_TITLE_MISMATCH',
          column: 'titulo',
          receivedValue: guideSectionTopicEnum.format.serialize(section.topic),
          expectedDescription: expectedTitle,
          message: messages.guideTitleMismatch(section.order, expectedTitle),
        }),
      );
    }
    const wordCount = countWords(section.text);
    if (wordCount < GUIDE_TEXT_MINIMUM_WORDS || wordCount > GUIDE_TEXT_MAXIMUM_WORDS) {
      issues.push(
        createIssue({
          ...location,
          code: 'GUIDE_TEXT_LENGTH_OUT_OF_RANGE',
          column: 'texto',
          receivedValue: String(wordCount),
          message: messages.guideTextLength(
            wordCount,
            GUIDE_TEXT_MINIMUM_WORDS,
            GUIDE_TEXT_MAXIMUM_WORDS,
          ),
        }),
      );
    }
    return issues;
  });
}

/** Every visited place has its five guide sections, titled in the fixed order. */
export function validateGuide(trip: Trip): ValidationIssue[] {
  return [...checkPlacesHaveFullGuide(trip), ...checkGuideRows(trip)];
}
