// The passenger authorizes interruptions for one train, one event at a time.
permit (
  principal is Passenger,
  action == Action::"interrupt",
  resource is Announcement
) when {
  context.observed == context.watched &&
  context.reliable &&
  context.changed &&
  (context.event == "platform" || context.event == "cancel" ||
   context.event == "boarding" ||
   (context.event == "delay" && context.delayAlerts))
};
