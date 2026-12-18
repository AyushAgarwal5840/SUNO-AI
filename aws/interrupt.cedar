// The passenger authorizes interruptions for one train, one event at a time.
permit (
  principal is Passenger,
  action == Action::"interrupt",
  resource is Announcement
) when {
  context.observed == context.watched &&
  context.reliable &&
  !context.duplicate &&
  context.changed &&
  ((context.urgency == "critical" &&
    (context.event == "platform" || context.event == "cancel" || context.event == "boarding")) ||
   (context.urgency == "important" && context.delayAlerts &&
    (context.event == "delay" || context.event == "departure")))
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
