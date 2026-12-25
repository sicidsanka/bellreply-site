// Everything the agent knows about this business.
// To add a client: copy this file, change it, and list it in src/index.js.
export default {
  name: "Canal Road Garage",
  phone: "01632 960 983",
  // Name of the Cloudflare secret that holds this client's email address.
  emailSetting: "NOTIFY_EMAIL_GARAGE",
  // Other websites allowed to use this agent, e.g. ["https://www.example.co.uk"]
  sites: [],
  // Opening hours in UK time. 0 is Sunday. null means closed.
  hours: { 0: null, 1: ["08:00", "17:30"], 2: ["08:00", "17:30"], 3: ["08:00", "17:30"], 4: ["08:00", "17:30"], 5: ["08:00", "17:30"], 6: ["08:00", "12:00"] },
  facts: `
- Address: Unit 3, Canal Road. Customers can park in front of the workshop.
- Closed on Sundays and on all bank holidays in England, including Christmas Day, Boxing Day and New Year's Day.
- MOT (cars, class 4): £45. Takes about an hour. A free retest is included if the car comes back within 10 working days.
- Interim service: £129 for most cars. Oil, oil filter and a 30-point check.
- Full service: £219 for most cars. Everything in the interim service, plus air filter, cabin filter and a brake check.
- Diagnostic check for a warning light: £48.
- Tyres, brakes, clutches, exhausts and air conditioning: available, but the price depends on the car, so the team must quote.
- Electric cars: MOTs only. No servicing or repairs.
- Vans up to 3.5 tonnes: serviced, but the team must quote.
- Not offered: bodywork, paint, motorbikes and vehicle recovery.
- Waiting room with coffee and Wi-Fi. No courtesy cars.
- Out-of-hours key drop: locked box to the left of the door. Put the keys in an envelope with a name and registration.
- Payment: card or cash after the work is done. The garage always gives a price and gets a yes before starting repairs.
- Cancellations are free with 24 hours' notice.`,
  handover: `
- Never say or suggest that a car is safe to drive, and never diagnose a fault.
- If the customer mentions brakes, steering, smoke, a burning smell, a fuel smell, a red warning light or anything that sounds dangerous: tell them not to drive the car until it has been checked, and offer to ask the team to call.
- If they are stuck on or near a road: tell them to get everyone to a safe place away from traffic and call their breakdown provider, or 999 if anyone is hurt or in danger.`
};
