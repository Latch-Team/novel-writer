# Novel Writer

Your job is to create a user interface to help a pseudo-novelist generate a book using LLMs. The back-end is already written; your job is to make the frontend. Make a great UI.

The first step is that the user must come up with a title and a genre.

From the title and genre, the server generates _book settings_ via `/api/v1/bookSettings`. The book settings contain a blurb, themes, and a list of characters (each with a name and description).

Next, the server generates _chapter summaries_ via `/api/v1/chapterSummaries`. This takes the book settings and produces a list of chapters, each with a title and blurb.

If the user is unhappy with any element of the book settings or chapter summaries at any point, they can edit them.

Once the user is happy with their synopsis (book settings + chapter summaries), they can start generating _chapters_ via `/api/v1/chapter`. Chapters can be generated in parallel, or edited by the user.

The user can also request an editorial _review_ of their manuscript so far via `/api/v1/review`.

The user should always have a good idea of how "complete" their book is.

They should have a comfortable UI for reading the book, as well as creating it.

For bonus points, they should be able to export their full manuscript.

There are four API endpoints — `/api/v1/bookSettings`, `/api/v1/chapterSummaries`, `/api/v1/chapter`, and `/api/v1/review`. There is one test script per endpoint, plus an `overview` helper:

`pnpm bookSettings "genre" "book title"` — generates book settings (blurb, themes, characters)

`pnpm chapterSummaries` — generates chapter summaries from the saved book settings

`pnpm overview` — shows chapter list and generation status

`pnpm chapter <chapter number>` — generates a chapter

`pnpm review` — generates an editorial review of all written chapters

These scripts save their output to `/out`. Delete the directory to reset.
