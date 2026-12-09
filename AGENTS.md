<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Keep one root session provider and auth-change subscription so navigation and protected caches stay consistent.
- Use owner-scoped Cloud policies for profiles and orders; validate menu items and totals in the database before insert to prevent client price manipulation.
- Order tracking reads stored status changed by the shop owner through Cloud; never simulate fulfillment with elapsed time.
- Keep only the temporary anonymous basket in browser storage; accounts, profiles and order records belong in Cloud.

- Prefetch private account queries in protected client-only route loaders and use suspense so loading never renders misleading empty profiles or histories.
