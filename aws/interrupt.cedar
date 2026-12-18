// The passenger authorizes interruptions for one train, one event at a time.
permit (
  principal is Passenger,
  action == Action::"interrupt",
  resource is Announcement
) when {
  context.profile == "railway" &&
  (context.observed == context.watched || (context.observed == "" && context.routeMatch)) &&
  context.reliable &&
  !context.duplicate &&
  context.changed &&
  ((context.urgency == "critical" &&
    (context.event == "platform" || context.event == "cancel" || context.event == "boarding")) ||
   (context.urgency == "important" && !context.sleep && context.delayAlerts &&
    (context.event == "delay" || context.event == "departure")))
};

// Selecting a keyword profile opts into its matches while awake.
permit (
  principal is Passenger,
  action == Action::"interrupt",
  resource is Announcement
) when {
  ["airport","hospital","campus","queue","custom"].contains(context.profile) &&
  context.event == "keyword" && context.urgency == "important" &&
  context.reliable && !context.sleep && !context.duplicate
};

// A direct safety instruction does not require a trip match or an active trip.
permit (
  principal is Passenger,
  action == Action::"interrupt",
  resource is Announcement
) when {
  context.event == "emergency" && context.urgency == "emergency" &&
  context.reliable && !context.duplicate
};
