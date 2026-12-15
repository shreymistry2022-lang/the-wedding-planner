import type { Guest } from '@/types/wedding';

export interface GuestSummary {
  totalNamedGuests: number;
  totalPlusOnesAllowed: number;
  totalInvitedCount: number; // named guests invited + confirmed/expected plus-ones
  attendingNamed: number;
  attendingPlusOnes: number;
  totalAttending: number;
  declinedCount: number;
  awaitingOrMaybeCount: number;
  notInvitedCount: number;
  responseRatePercent: number;
  adultsAttending: number;
  childrenAttending: number;
  seatedCount: number;
  unseatedAttendingCount: number;
  mealBreakdown: Record<string, number>;
}

/**
 * Calculates accurate guest & RSVP metrics.
 * Households are used purely for grouping and never inflate guest counts.
 */
export function calculateGuestSummary(guests: Guest[]): GuestSummary {
  const totalNamedGuests = guests.length;
  const totalPlusOnesAllowed = guests.filter((g) => g.plusOneAllowed).length;

  const invitedNamed = guests.filter((g) => g.rsvpStatus !== 'not_invited');
  const attendingGuests = guests.filter((g) => g.rsvpStatus === 'attending');
  const declinedGuests = guests.filter((g) => g.rsvpStatus === 'declined');
  const awaitingOrMaybe = guests.filter(
    (g) =>
      g.rsvpStatus === 'awaiting_response' ||
      g.rsvpStatus === 'invitation_sent' ||
      g.rsvpStatus === 'maybe'
  );
  const notInvited = guests.filter((g) => g.rsvpStatus === 'not_invited');

  const attendingPlusOnes = attendingGuests.filter(
    (g) => g.plusOneAllowed && g.plusOneRsvpStatus === 'attending'
  ).length;

  const respondedCount = attendingGuests.length + declinedGuests.length;
  const responseRatePercent =
    invitedNamed.length > 0 ? Math.round((respondedCount / invitedNamed.length) * 100) : 0;

  const adultsAttending =
    attendingGuests.filter((g) => g.ageGroup !== 'child').length + attendingPlusOnes;
  const childrenAttending = attendingGuests.filter((g) => g.ageGroup === 'child').length;

  const seatedCount = guests.filter((g) => Boolean(g.tableId)).length;
  const unseatedAttendingCount = attendingGuests.filter((g) => !g.tableId).length;

  const mealBreakdown: Record<string, number> = {};
  for (const g of attendingGuests) {
    const meal = g.mealPreference?.trim() || 'Unspecified';
    mealBreakdown[meal] = (mealBreakdown[meal] || 0) + 1;
  }

  return {
    totalNamedGuests,
    totalPlusOnesAllowed,
    totalInvitedCount: invitedNamed.length,
    attendingNamed: attendingGuests.length,
    attendingPlusOnes,
    totalAttending: attendingGuests.length + attendingPlusOnes,
    declinedCount: declinedGuests.length,
    awaitingOrMaybeCount: awaitingOrMaybe.length,
    notInvitedCount: notInvited.length,
    responseRatePercent,
    adultsAttending,
    childrenAttending,
    seatedCount,
    unseatedAttendingCount,
    mealBreakdown,
  };
}
