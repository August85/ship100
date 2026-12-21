# LinkedIn post draft (do not post automatically)

Day 39 of Ship 100: a Timestamp & ID Decoder.

A lot of the IDs in your logs have a time hidden inside them. A UUIDv7, a ULID, a Discord message ID and a MongoDB ObjectId can all tell you when they were made, if you know which bits to read.

So I built a page that reads them. Paste one value and it works out what it is, shows the time in your zone, and colours each piece so you can see where the time ends and the random part begins. It also reads Unix times, dates and JWTs.

My favourite part is the awkward case. An 18-digit number could be a post on X, a Discord message or a count of nanoseconds. Instead of guessing quietly, it shows you each reading with its date and lets you pick.

People paste tokens into tools like this, so the page is set up so the browser blocks it from sending anything anywhere. Nothing you paste is saved.

Built in a day with plain HTML and JS. Nothing was reused from earlier days except the page template.

Try it: https://august85.github.io/ship100/days/039-timestamp-and-id-decoder/

Which ID format should it learn next?
