# Gabriel Gil — portfolio

Portfolio for agencies and startups. A single static page (`index.html`), with English by default and a button to switch to Spanish. It needs no build step and has no dependencies.

## Publish it on Vercel

1. Create an empty repository on GitHub (for example `gabriel-gil-portfolio`).
2. Upload these files:
   ```bash
   git init
   git add .
   git commit -m "Portfolio for agencies"
   git branch -M main
   git remote add origin https://github.com/gabrielgilbord/gabriel-gil-portfolio.git
   git push -u origin main
   ```
3. On vercel.com: **Add New → Project**, choose the repository and click **Deploy**. Leave the framework preset on "Other".

## Edit the content

- **Projects:** the `cases` array in the `<script>` at the end of `index.html`. Each project has its English and Spanish text.
- **Technologies:** the `stack` array.
- **Spanish text:** the `es` object. Every key matches a `data-k` attribute in the HTML.
- **Prices and contact:** the "How I work with agencies" and "Contact" sections.
