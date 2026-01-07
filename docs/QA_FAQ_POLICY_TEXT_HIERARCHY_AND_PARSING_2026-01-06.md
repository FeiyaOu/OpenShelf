# Q&A: FAQ policy text hierarchy + parsing

## User question 1
can you edit the text a little bit? right now it just shows what it get from db, but I want you to redesign the UI, like have some hierachy in the texts using font size and font weight. reduce line spaces to look more compact. can you do this? 

## Assistant answer 1 (exact)
Updated the FAQ policy display to be more “designed” instead of raw DB text.

- Added hierarchy parsing in [src/app/faq/FAQTabs.tsx](src/app/faq/FAQTabs.tsx):
  - Headings (e.g. “Returns Accepted If”, “Delivery Fee”, “📌 Important Notes”) render as `text-base font-semibold`
  - Items under headings render as compact bullet lists (`text-sm`, `space-y-1`, `leading-6`)
  - Regular sentences render as compact paragraphs (`text-sm`, `leading-6`)
- Reduced the big empty-line spacing by treating blank lines as a light separator (not huge vertical gaps).
- Avoids duplicated title lines (seeded content starts with “Return Policy”, etc.) by skipping the first line if it matches the card title.

Refresh `/faq`, click a tab, and you should see a tighter, more readable layout.

## User question 2
can you tell me how have you done this task? can you teach me ? it is like the magic, just tell me how you recognize what are the headlines with the raw text?

## Assistant answer 2 (exact)
In the FAQ page, the DB gives you one big plain string (with newlines). To “redesign” it, I didn’t rely on any special library—just a small parser that:

1) splits the text into lines  
2) labels each line as “heading”, “list item”, or “paragraph” using simple rules  
3) renders each label with different Tailwind styles (font size/weight/spacing)

The logic is in [src/app/faq/FAQTabs.tsx](src/app/faq/FAQTabs.tsx).

## 1) Step 1: Split into lines
```ts
const rawLines = content.split(/\r?\n/)
const lines = rawLines.map((l) => l.trim())
```
Now we can reason about each line separately.

## 2) Step 2: Detect headings (“headlines”)
I used a helper:

```ts
function isHeadingLine(line: string): boolean {
  if (line === '📌 Important Notes') return true
  if (/:$/.test(line)) return true // lines ending with “:”
  return false
}
```

So headings are recognized in two ways:
- **Exact match**: `"📌 Important Notes"` is always treated as a heading.
- **Ends with a colon**: lines like `"Returns Accepted If:"`, `"Delivery Fee:"`, `"When to Pay:"` are almost always section headers in policy text.

This is the key “magic”: headings usually have a consistent pattern (especially the trailing `:`), so a simple rule works well.

## 3) Step 3: Detect list items under headings
After a heading, the next lines often are bullet-style items, even if they don’t literally start with `-` or `•`. So I track a flag `afterHeading`.

Then I treat a line as a list item if:
- it starts with `-` or `•`, OR
- it comes right after a heading and “looks like a short item” (not too long, not ending with `.?!`)

That’s this part:
```ts
const looksLikeListItem =
  startsBullet ||
  (afterHeading &&
    normalized.length <= 90 &&
    !/[\.!?]$/.test(normalized) &&
    !/:$/.test(normalized))
```

So for example, after `"Returns Accepted If:"`, lines like:
- “You received the wrong book”
- “The book is significantly different from its description”
become list bullets even though they don’t start with “-”.

## 4) Step 4: Everything else becomes paragraphs
If it’s not a heading and not a list item, I append it to a “paragraph buffer” and later render it as `<p>` with compact spacing.

## 5) Rendering: different style per block type
Once I have blocks like:
- heading
- list
- paragraph

I render them with different Tailwind classes:
- headings: `text-base font-semibold`
- paragraphs: `text-sm leading-6`
- lists: `list-disc space-y-1 text-sm leading-6`

That’s how you get hierarchy + compact layout from raw text.

If you want, I can walk you through a tiny example input and show exactly how each line gets classified (step-by-step).
