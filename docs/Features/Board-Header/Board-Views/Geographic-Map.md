# Geographic map

## What it is

Choose **Board View → Geographic map** to plan visits or see where work
is happening. Each marker represents a card location with coordinates.
A card can have several markers. WeKan also reads coordinates imported
from Trello. For a floor plan, use the separate [Map view](Map-View.md).

## How to use it

Filter cards or click a marker to open its card. Drag a marker to move it. Choose an unplaced card or Add card, then click the map. Route connects visible points in board order. Import GPX or GeoJSON to overlay a route for this visit.

1. Open a card and add a location with latitude and longitude. Or choose
   an unplaced card in the map's side panel and click its destination.
   You can also drag an unplaced card onto the map.
2. Click an empty spot to create a card there. Enter its title, choose a
   list and swimlane and save. **Add card** starts at the map centre.
3. Click a group to zoom in, or use the side panel to open individual
   cards at the same address. Click a marker to open its card. If you can
   edit the card, drag its marker to change the saved coordinates.
4. Search by card title, place or address. Filter by list, swimlane,
   label or member. Use the crosshairs to find a point or fit the map
   to all matching points. The expand button toggles full screen.

## Find your current location

Press the circular crosshair below the zoom controls. Allow the browser to
use your location. The map centres on a blue dot for that reading. Press
again for a fresh reading. Only the map centre changes. The dot stays out
of your cards, routes and exports. The tile provider receives requests
for the new area.

To save the coordinates, open a card and choose **Save · Current location**
in [Location](../../Cards/Locations/README.md). Each press adds one point
that people with access to the card can see. Check the browser and device
location permissions if the control is unavailable. Use HTTPS or localhost.
A site Permissions Policy can also restrict geolocation.

## Plan a route

For one card, drag locations in its **Location** section to set the order of the stops. Press **Route** to check the result.
The button appears when at least two locations have coordinates. The map
numbers the stops in saved order. Close it to return to the same card.
For a route across cards use the board's geographic map.

**Route** connects matching card locations with straight lines, in
swimlane, list, card and location order. Panning leaves the selection
unchanged. Reorder cards on the board to change the visit order.

If the administrator enables openrouteservice, choose car, bicycle or
walking and press **OpenRouteService** to calculate a path between
2–50 points. This preserves the visit order. Recalculate after changing
the stops. If address search is enabled, submit an address and select
a result to centre the map. Click the map to place a card there.

## Exchange files

Import a GPX track, route or waypoints, or GeoJSON points, lines or
multilines. The overlay lasts until you clear it, load another file
or leave the view. Importing creates no cards. The limits are 50,000
coordinates and 5 MiB, or a smaller site import limit.

Choose GPX or GeoJSON and **Export** to save the matching card locations,
the displayed route and any overlay. The file includes names and exact
coordinates. Check its contents before sharing. Site import and export
restrictions apply.

## Enable the view and choose services

In [Admin Panel → Settings → Features](../../Admin-Panel/Settings/Features.md),
enable **Geographic map** and save. It starts off. Keep the **Location**
card field enabled on the site and board. The browser needs WebGL 2.

- Leave the style blank to use [OpenFreeMap](https://openfreemap.org/quick_start/)
  with OpenStreetMap data. No key or local tile server is needed.
  Alternatively enter an HTTPS MapLibre style JSON URL. Its resources must
  allow browser access from WeKan. Keep the provider attribution visible.
  The style URL is public to clients. Never put secrets in it.
- Opening the view requests the style, fonts and map tiles from the
  configured providers. They can see the browser IP and the area viewed.
  WeKan draws card markers and straight lines locally.
- Address search and road routing are separate, optional switches. Set
  `OPENROUTESERVICE_API_KEY` in the WeKan server environment and restart
  WeKan. Enable only the services you intend to use. When a board member
  submits a search or requests directions, the server sends the address or
  ordered coordinates to [openrouteservice](https://openrouteservice.org/restrictions/).
  Provider quotas apply. The key stays on the server.
