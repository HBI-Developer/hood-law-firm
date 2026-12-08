import { data, type LoaderFunctionArgs } from "react-router";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import { AboutHero, IdentitySection, TeamSection } from "./components";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang } = params,
    [teamCollection, teamError] = await hooddb.getTeams((lang as Locale) || "en");

  return data({
    team: teamCollection.map(({ id, job, name, image, bio }) => ({
      id,
      job,
      name: name.replace(/-/g, "\u2011"),
      image,
      bio,
    })),
    teamError,
    metaTags: pageMetaTags(t, t("link.about"), t("about.description")),
  });
};

export const meta = createMeta;

export default function About() {
  return (
    <>
      <AboutHero />
      <TeamSection />
      <IdentitySection />
    </>
  );
}
