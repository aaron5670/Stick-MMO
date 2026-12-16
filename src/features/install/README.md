# Install App

[Install controls](index.ts) run once at browser startup on secure mobile pages with a manifest. The button below the connection badge uses the one-shot browser prompt when available. Safari and browsers without a prompt get manual instructions. Installed display modes, iOS standalone launches and the installation event hide the control.

Run `npm run test:online` for the packaged browser checks. Inspect the install screenshots under `tmp/screens`. Use `REVIEW_STICKS=1 REVIEW_ONLINE=1 REVIEW_INSTALL=1 npm run review` for the hosted comparison.
