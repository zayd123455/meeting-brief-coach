# Meeting Brief Coach

A coach that learns from links you give it and turns any meeting transcript into a brief. Final project for OIM3690.

The plan is in [PROPOSAL.md](PROPOSAL.md).

## Built with

- **supabase-js 2.45.4**, loaded from jsDelivr: sign-in, and saving and reading each person's sources and briefs.
- **Geist** (Google Fonts): all the interface text.
- **Geist Mono** (Google Fonts): small labels such as the source type, the date and source titles.
- **Newsreader**, italic (Google Fonts): quotes from your own call, so your words look different from the coach's.
- **Supadata** (an outside service, called only from `api/_video.js`): gets the transcript and title of a YouTube video or an Instagram post. Its key lives in Vercel as `SUPADATA_API_KEY`.
