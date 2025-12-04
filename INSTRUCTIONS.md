# Novel Writer

Your job is to create a user interface to help a pseudo-novelist generate a book using LLMs. The back-end is already written; your job is to make the frontend. Make a great UI.

The first step is that the user must come up with a title and a genre.

From the title, the server can generate a _synopsis_. The synopsis contains a blurb, some themes, a list of characters, and a list of chapters (each of which has its own blurb.)

If the user is unhappy with any element of the synopsis at any point, they can edit it.

Once the user is happy with their synopsis, they can start generating _chapters_. Chapters can be generated in parallel, or edited by the user.

The user should always have a good idea of how "complete" their book is.

They should have a comfortable UI for reading the book, as well as creating it.

For bonus points, they should be able to export their full manuscript.

There are only two API endpoints - `/api/v1/synopsis` and `/api/v1/chapter`. Use the following scripts to test them:

`npm run synopsis "book title"`

`npm run overview`

`npm run chapter <chapter number>`

These scripts save their output to `/out`. Delete the directory to reset.