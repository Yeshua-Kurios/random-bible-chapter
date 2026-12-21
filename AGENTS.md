# Random Bible Chapter
Preserve existing reader, trivia, memory and settings behavior when making updates.
Use targeted edits to existing files. Run JavaScript syntax checks and a browser smoke test.
A local commit does not establish deployment. Verify the actual hosted build and reload banner before reporting an update as live.
Existing hosting includes GitHub Pages and a Cloudflare Workers configuration. Confirm the owner's live URL and available deployment credentials. Report a deployment blocker accurately.

The live site is https://yeshua-kurios.github.io/random-bible-chapter/.
The owner authorizes direct commits and pushes to main for this site's deployment, without a PR.
Publish through .github/workflows/deploy.yml using GitHub Actions Pages mode. The workflow stamps the HTML and service worker with the build commit and creates version.json.
After publishing, wait for the deployment to succeed and verify version.json matches the commit, the full app loads, and an existing client can display the reload banner. Report success only after live verification.
