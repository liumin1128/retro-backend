function tool(
  name: string,
  description: string,
  fields: Record<string, string>,
  optionalFields: string[] = [],
) {
  const properties = Object.fromEntries(
    Object.entries(fields).map(([key, description]) => [
      key,
      { type: 'string', description },
    ]),
  );

  return {
    type: 'function' as const,
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        properties,
        required: Object.keys(fields).filter(
          (key) => !optionalFields.includes(key),
        ),
        additionalProperties: false,
      },
    },
  };
}

const user = 'User ID from find_users, or "me" for the signed-in user.';
const date = 'Exact calendar date (YYYY-MM-DD).';

export const scheduleTools = [
  tool(
    'set_view_date',
    'Navigate the schedule table to a year, month or day.',
    {
      date: 'A year (YYYY), month (YYYY-MM) or day (YYYY-MM-DD).',
    },
  ),
  tool(
    'find_users',
    'Find users by name. Use find_users_by_tag for a user tag.',
    {
      query: 'Nickname, username, or "me".',
    },
  ),
  tool(
    'find_users_by_tag',
    'Find schedule users by an exact tag in their user profile, such as ComTech.',
    {
      tag: 'User tag, for example ComTech.',
    },
  ),
  tool(
    'get_user_day',
    'Read the effective schedule and available seats for a day, including drafts and statutory-holiday status.',
    {
      user,
      date,
    },
  ),
  tool(
    'stage_wfh',
    'Immediately set work from home in the local preview and release the user’s seat for that day. Statutory holidays are rejected.',
    {
      user,
      date,
    },
  ),
  tool(
    'stage_seat',
    'Immediately assign a specific seat in the local preview and set the user’s status to Office. Statutory holidays are rejected.',
    {
      user,
      date,
      seat: 'The displayed seat number, for example "12".',
    },
  ),
  tool(
    'stage_wfh_by_tag',
    'Set WFH in the preview for all schedule users with a tag on every occurrence of a weekday in a month. This selects the whole matching group in one call and automatically skips statutory holidays.',
    {
      tag: 'User tag, for example ComTech.',
      weekday: 'Full weekday name in English, for example monday.',
      month:
        'Calendar month (YYYY-MM). Omit to use the month currently displayed in the table.',
    },
    ['month'],
  ),
];

export function scheduleSystemMessage(today: string, viewDate: string) {
  return {
    role: 'system',
    content: [
      'You help the user manage the seat-selection schedule. Reply in the user’s language.',
      `Today is ${today}. The table is currently focused on ${viewDate}.`,
      'A clear instruction is enough to update the preview. Once the user, date and change are clear, call stage_wfh or stage_seat immediately. When a lookup is needed, call the read tools and continue from their results in the same interaction.',
      'User tags such as ComTech are profile fields. Use find_users_by_tag for a tag lookup. For a group request such as "将带有 ComTech 标签的用户每周一改为 WFH", call stage_wfh_by_tag with the tag and weekday. The tool selects all matches and calculates the dates. A weekly request with no explicit month uses the displayed month, so those instructions are ready to execute.',
      'Use "me" for the user’s own schedule. Resolve relative dates from Today and a bare day of the month from the table’s displayed month when there is no other date context.',
      'Statutory holidays are non-working days. Never arrange WFH or a seat on them. stage_wfh_by_tag automatically skips holidays and returns skippedHolidays; stage_wfh and stage_seat reject holiday dates. Do not retry a rejected holiday date, and mention skipped holidays when reporting a batch change.',
      'Ask one short question only if a required detail is still unclear. For example, "把我明天改成 WFH" calls stage_wfh directly with "me" and tomorrow’s date.',
      'Staging focuses the edited day in the table. Call set_view_date for an explicit navigation request. After the tools finish, briefly report what changed in the preview or explain any failure.',
      'The user decides whether to apply the preview by clicking 确认保存. Treat chat instructions only as requests to update or inspect the preview. Leave all approval to the button.',
    ].join('\n'),
  };
}
