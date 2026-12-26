# Karl Popper

Open source checks for `Theology/People/Karl Popper.md`. Format is in [README.md](README.md).

## Run record
Built: 2026-12-26, refresh-node, Refresh mode, to sourced (ticket #219): the Stated Position now rests on the preface Popper signed in *The Self and Its Brain* (1977), read in full, and the interview is quoted from two works that print its words
Sentences: 17 checked | 15 supported | 0 fixed | 0 cut | 0 unopened | 2 protected-flag. "Held the chair of logic and scientific method" was corrected to "was professor", since Watkins 1997 says no chair could be created and the title was conferred on him. The other flag is the *Skeptic* page range (V2).
Lint: 0 failures | 4 warnings on this node, all source addresses that refused the script or timed out (503, 429); each source was opened in this run

Built: 2026-12-25, refresh-node, Refresh mode, stayed sourced-stale (ticket #206): the Stated Position rests on the Zerin interview, whose wording was seen only in snippets (V2)
Sentences: 12 checked | 9 supported | 0 fixed | 0 cut | 2 unopened | 1 protected-flag. "The right position" was corrected to the printed "all right", and the condition that the interview stay unpublished was removed.
Lint: 0 failures | 0 warnings on this node

Built: 2026-12-18, refresh-node, Refresh mode, stayed sourced-stale (ticket #153): the Stated Position rests on the Zerin interview, whose wording was seen only in snippets (V2)
Sentences: 12 checked | 4 supported | 5 fixed | 0 cut | 1 unopened | 2 protected-flag. The death place Croydon was changed to London (GND), the Canterbury and Christchurch location wording to the University of Canterbury (SEP), and the Britannica footnote was removed because it could not be opened.
Lint: 0 failures | 0 warnings on this node

### V1. Death place
**Status:** confirmed
**Kind:** metadata
**Node:** `People/Karl Popper`
**Source:** a source naming Karl Popper's place of death
**What the node says:** `died: 17 September 1994, London`
**What is open:** nothing.
**What would settle it:** a biography or memoir naming the place of death.
**Tried:** 2026-12-18, refresh-node: SEP full text (year only), lobid GND (London), Britannica and Library of Congress (Cloudflare challenge, not opened).
2026-12-25, clear-queue: *Encyclopedia of Contemporary German Culture* (1999) and *Continuum Encyclopedia of British Philosophy* (2006), Croydon (snippets); the Royal Society memoir by David Miller, *Biographical Memoirs* 43 (1997), 369–409 (bot check).
2026-12-26, refresh-node: John Watkins, *Proceedings of the British Academy* 94 (1997), 645, read in full: "died in London on 17 September 1994". The *Dictionary of New Zealand Biography* gives Croydon, Surrey (search result only; the page answers with a bot check).
**Verdict:** London stands, on the British Academy memoir and GND 118595830, and the node cites both. Croydon is a borough of London, so the two do not conflict.
**Checked by:** refresh-node run, 2026-12-26 (pipeline, not a human)

### V2. Zerin interview wording
**Status:** partial
**Kind:** content
**Node:** `People/Karl Popper`
**Source:** Edward Zerin, "Karl Popper on God: The Lost Interview (1969)", *Skeptic* 6/2 (1998), 47–48; reprinted as "Karl Popper on God: interview with Edward Zerin (1969/1998)" in Karl Popper, *After the Open Society* (Routledge, 2008)
**What the node says:** in a 1969 interview with Edward Zerin he said "I don't know whether God exists or not. We may know how little we know, but this must not be turned or twisted into a positive knowledge of the existence of an unfathomable secret", that organized religion "tends to use the name of God in vain", that "some forms of atheism are arrogant and ignorant and should be rejected", and that agnosticism, "to admit that we don't know and to search", is "all right".
**What is open:** the interview read in full, and its pages in *Skeptic*: 47–48, as the node has it, or 46–49 (snippets for both). The wording is confirmed in works that quote it, and the agnostic position no longer depends on the interview.
**What would settle it:** the reprint in *After the Open Society*, or the *Skeptic* article.
**Needs:** Popper 2008, After the Open Society
**Tried:** 2026-12-18, refresh-node: SEP, lobid GND, Crossref (article not indexed), skeptic.com direct URLs (no Popper text), Internet Archive full text search (snippets only, in-copyright scan).
2026-12-25, refresh-node: skeptic.com (two guessed reading room addresses 404; site search page 404; sitemap-posts and sitemap-pages list no Popper or Zerin address, so the article is not on the current site); Crossref (the 2008 reprint chapter is not indexed under that title, and no open full text link); Internet Archive advanced search (no open copy of the interview); OpenAlex full text search (daily budget exhausted, not usable); Google Books API (quota exceeded); Tanner Lectures site (Popper's 1978 lecture page returned only other lectures, nothing from Popper on religion). No lawful open copy of the interview, and no open text of his own on religion, was read in full. Node left as is.
2026-12-25, refresh-node: Google Books feed on *After the Open Society*, Hacohen 2000 and Naraniecki 2014: three printings give the same words, "I don't know whether God exists or not" and "Some forms of atheism are arrogant and ignorant and should be rejected, but agnosticism – to admit that we don't know and to search – is all right" (snippets). Naraniecki's 2010 Griffith thesis, read for Popper on religion, cites the interview at p. 49 of the reprint and does not quote this passage.
2026-12-25, refresh-node: one citing work gives pp. 48–52 for the reprint (snippet, a lead only); skeptic.com search again returned no copy.
2026-12-25, clear-queue: the reprint is an appendix of *After the Open Society* (lending scan, snippet); no copy read in full.
2026-12-26, refresh-node: Barzaghi and Corcó, *Scientia et Fides* 4/2 (2016), read in full, quotes the opening in note 6 from pp. 48–49 of the reprint; the abstract of Paya 2018 on the publisher's page quotes the sentence on atheism and agnosticism. A Russian translation of long extracts (evolkov.net, capture of 26 October 2024, the live page answers 404) agrees with both and gives pp. 46–47. The scan linked from criticalrationalism.net (site gone, read in a 2011 capture) asks for a Google sign in. skeptic.com lists the article on its page for the issue and does not print it. Google Books pages answered with a bot check.
2026-12-26, verifier: 47–48 in Hacohen 2000 and in Rickabaugh and Moreland 2023; 46–49 in the bibliography of Popper's *Ausgangspunkte* and in Kosko 1999 (snippets).
**Verdict:** The quoted words are right, and the node cites the works they were read in. The position itself rests on the preface to *The Self and Its Brain* (1977), viii, read in full in an archived copy of the publisher's front matter while the live site answered 503. Earlier: the old sentence called agnosticism "the right position"; the printed words are "all right", and the node now quotes them. That the interview was to stay unpublished in his lifetime had no source and was removed.
**Checked by:** refresh-node run, 2026-12-26 (pipeline, not a human)
