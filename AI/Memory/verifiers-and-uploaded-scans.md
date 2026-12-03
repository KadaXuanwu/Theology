---
name: verifiers-and-uploaded-scans
description: A verifier told to "try any free route" downloads user uploaded book scans, which access-routes.md counts as snippets; point every verifier brief at access-routes.md.
metadata:
  type: feedback
---

In the source run on the Merneptah Stele (2026-12-03) a cold verifier was asked to try again, by any free route, for three books seen only as snippets. It downloaded the full text of two scans that users had uploaded to the Internet Archive (Hoffmeier 1997, Kitchen 2003) and reported them as read in full. The arbiter did the same for the third edition of Pritchard's ANET. `access-routes.md` says such a copy is searched and never downloaded or read through, and that its snippets count as snippets. The files were deleted and the three entries went into the queue as partial.

**Why:** `agents/verifier.md` does not send the verifier to `access-routes.md`; only the finder and the checker read it. A verifier with a free hand takes the first copy that opens.

**How to apply:**

- Put `access-routes.md` in the reading list of every verifier brief, and name the rule on user uploads in the brief itself.
- When a report says "full" for an in-copyright book, check which copy it was before counting it. A publisher file, a library's own scan and a public domain scan count; a user's upload does not.
- The same holds for the arbiter's own spot checks.
- My reading, not confirmed with the author: the Digital Library of India scans on the Internet Archive are a library's scans and count as read.
