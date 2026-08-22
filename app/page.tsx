import { FlowSimulator } from "@/components/landing/flow-simulator";
import { Hero } from "@/components/landing/hero";
import { RbacSandbox } from "@/components/landing/rbac-sandbox";
import { TokenInspector } from "@/components/landing/token-inspector";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Section } from "@/components/site/section";
import { DEFAULT_ORG_ID, DEMO_USER, findOrg } from "@/lib/demo/data";
import { signSessionToken } from "@/lib/jwt/tokens";

/**
 * Rendered per request, not prerendered.
 *
 * Two reasons, both real: the header reflects the caller's session, and the
 * inspector must show a token signed *now*. A prerendered page would bake one
 * token into the HTML at build time, so every visitor would share it and its
 * expiry countdown would already have run out before the page was ever served.
 */
export const dynamic = "force-dynamic";

export default async function Home() {
  // Signed on the server so the inspector below is decoding a genuine token
  // rather than a hard-coded string that merely looks like one.
  const sampleToken = await signSessionToken({
    sub: DEMO_USER.sub,
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    organization: findOrg(DEFAULT_ORG_ID),
    roles: ["admin"],
  });

  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />

        <Section
          id="flow"
          eyebrow="The flow"
          title="Seven hops from click to session"
          description="This is the exact sequence a real Auth0 login performs. The PKCE values below are generated in your browser right now — copy the verifier, hash it with SHA-256, and you will get the challenge shown beside it."
        >
          <FlowSimulator />
        </Section>

        <Section
          id="inspector"
          eyebrow="The tokens"
          title="What actually comes back"
          description="A token is not an opaque secret — it is signed, not encrypted, and anyone holding it can read every claim inside. This one was signed by this server a moment ago."
        >
          <TokenInspector initialToken={sampleToken} />
        </Section>

        <Section
          id="rbac"
          eyebrow="Access control"
          title="Roles decide, the server enforces"
          description="Authentication answers who you are. Authorization answers what you may do — and it is the half that actually gets breached. Hold some roles below and watch the answers change."
        >
          <RbacSandbox />
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
