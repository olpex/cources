/** State of one announcement subscription switch for the signed-in visitor. */
export type AnnouncementSwitch = { checked: boolean; disabled: boolean };

/**
 * A registered student belongs to exactly one course, and the subscription to
 * its announcements is created at registration and must stay on: the switch is
 * locked in the "on" position instead of letting the student unsubscribe.
 * Switches of other courses are locked in the "off" position.
 */
export function announcementSwitch(
  courseId: string,
  myCourseId: string | null,
  subscribed: boolean,
  known = true,
): AnnouncementSwitch {
  if (!known) return { checked: subscribed, disabled: true };
  if (!myCourseId) return { checked: subscribed, disabled: false };
  return courseId === myCourseId
    ? { checked: true, disabled: true }
    : { checked: false, disabled: true };
}
