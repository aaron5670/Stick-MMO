# Elastic Beanstalk archive

Run `npm run check` with Node.js 24 and then `npm run test:online`. The latter unpacks the ZIP in a temporary directory, starts the server locally and checks the health endpoint, room counts, pistol effects, two-way movement, collision, departure and reconnection.

The [archive builder](../scripts/beanstalk.mjs) packages the standalone HTML (including the city artwork), license notices, Node server, start command and nginx WebSocket route in `dist/stick-mmo.zip`. Use a single Node.js 24 instance with port 8080 and `/__healthcheck`. The [room](../server/README.md) keeps state in process memory. Building the ZIP does not deploy it.
