# Technical Explanation: REST-to-GraphQL Migration

## Decision Summary
ShopStream is migrating its public-facing API from REST to GraphQL over the next 8 weeks to reduce frontend latency and eliminate custom endpoint overhead.

---

## Why We Chose This
- **Eliminating Over-Fetching & Endpoint Bloat**: A REST API uses fixed endpoint URLs that return predefined data structures. Currently, 15 of our 47 REST endpoints exist solely to serve custom data shapes for our mobile app. GraphQL allows client applications (web and mobile) to request only the specific fields they need in a single query, much like selecting items from a buffet.
- **40% Latency & Traffic Reduction**: Consolidating multiple REST calls into single GraphQL queries will reduce frontend API call volume by 40%.
- **Rejected Alternatives**: We considered building a Backend-for-Frontend (BFF) translation layer, but rejected it due to the operational complexity of managing another service. Standardizing REST endpoints was also evaluated, but failed to address differing data shape requirements between web and mobile.

---

## Risks and Mitigations
- **Learning Curve**: Two of the three full-time backend engineers are new to GraphQL. We are pair-programming during the first two sprints to accelerate knowledge sharing.
- **Query Performance & Deep Nesting**: Unbounded GraphQL queries can cause heavy database joins. We are implementing query depth limiting and complexity scoring middleware to guard against expensive queries.
- **Caching Complexity**: Unlike HTTP GET requests in REST, GraphQL POST request payloads are harder to cache at the HTTP edge. We are using Redis response caching at the resolver layer to maintain high throughput.

---

## What This Means for Priya
Welcome to the team, Priya! During your onboarding, you will participate directly in the GraphQL migration alongside your teammate, Marcus. You will help build and schema-verify the new GraphQL query resolvers for the core user analytics module.

---

## Next Steps
1. **Repository Access**: Clone the `shopstream-graphql-service` repository from GitHub.
2. **Setup Local Environment**: Follow the setup instructions in the repository `README.md` to start the GraphQL gateway locally.
3. **Onboarding Sync**: Meet with Marcus at 10:00 AM on Monday for a walkthrough of our schema definitions and resolver structure.
