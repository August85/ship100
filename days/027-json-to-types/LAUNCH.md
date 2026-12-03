# LinkedIn post draft (not posted)

Day 27 of 100: JSON to Types.

Every time I hook up a new API I do the same chore: copy a response, then hand-write the model for whatever app I'm in. TypeScript on the web, Codable in Swift, a data class on Android, a dataclass in a Python script.

So today's tool does it for me. Paste JSON, pick a tab, copy.

• TypeScript interfaces, Swift Codable structs, Kotlin data classes (kotlinx.serialization), Python dataclasses with a from_dict
• Merges every item in an array, so keys that are sometimes missing come out optional and sometimes-null fields come out nullable
• snake_case and kebab-case keys get proper camelCase names, with the original key kept in CodingKeys / @SerialName
• Objects with the same shape share one type, named from the key ("repos" → Repo)
• Tells you the line and column when the JSON is broken

It all runs in your browser. Nothing is uploaded, no sign-up, no tracking.

Reused: no code from earlier days, just the same no-build setup.

Follow along: https://august85.github.io/ship100/
Today's tool: https://august85.github.io/ship100/days/027-json-to-types/
