export default function getOpportunities(opportunities: number, lang: Locale) {
  switch (lang) {
    case "ar": {
      if (opportunities === 1) {
        return `فرصة واحدة`;
      } else if (opportunities === 2) {
        return `فرصتان`;
      } else if (
        // Stryker disable next-line EqualityOperator: opportunities === 2 is handled above
        opportunities > 2 &&
        opportunities < 11
      ) {
        return `${opportunities} فرص`;
      } else {
        return `${opportunities} فرصة`;
      }
    }

    case "en": {
      if (opportunities === 1) {
        return "One opportunity";
      } else {
        return `${opportunities} opportunities`;
      }
    }
  }
}
