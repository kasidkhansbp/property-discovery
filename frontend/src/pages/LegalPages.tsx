// The public legal pages, linked from the footer (components/SiteFooter.tsx):
// privacy, cookies, terms, and data sources. They sit outside the sign-in gate
// and make no API calls, so anyone can read them.
//
// The text describes what the code does today. If you change what is stored,
// who receives it, or which cookies are set, change the matching page and
// LEGAL_UPDATED (legal.ts) too.

import { useEffect, type ReactNode } from "react";
import { Link, ScrollRestoration } from "react-router-dom";

import { HouseAnimation } from "../components/HouseAnimation";
import { SiteFooter } from "../components/SiteFooter";
import { openCookieSettings } from "../consent";
import { LEGAL_UPDATED, OPERATOR } from "../legal";
import { DEFAULT_TITLE } from "../routes";

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ${DEFAULT_TITLE}`;
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title]);

  return (
    <>
      <header className="appnav">
        <div className="appnav__inner">
          <Link to="/" className="appnav__brand" aria-label="lookbyb home">
            <HouseAnimation width={32} className="house--nav" />
            <span className="appnav__wordmark" aria-hidden="true">
              lookbyb
            </span>
          </Link>
        </div>
      </header>
      <main className="legal">
        <h1>{title}</h1>
        <p className="legal__updated">Last updated {LEGAL_UPDATED}</p>
        {children}
      </main>
      <SiteFooter />
      <ScrollRestoration />
    </>
  );
}

function OperatorName() {
  return OPERATOR.name ? <>{OPERATOR.name}</> : <mark>[operator name to be added]</mark>;
}

function ContactEmail() {
  return OPERATOR.email ? (
    <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
  ) : (
    <mark>[contact email to be added]</mark>
  );
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/** A table that scrolls inside its own box on a phone. */
function LegalTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="legal__table">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Privacy ------------------------------------------------------------------

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        lookbyb is run by <OperatorName />, the controller of the personal data described
        here. For any question about your data, email <ContactEmail />.
      </p>

      <h2>If you sign in</h2>
      <p>We hold:</p>
      <ul>
        <li>
          <strong>Your Google profile:</strong> account ID, email address, name and a link to
          your profile picture. We never see your Google password.
        </li>
        <li>
          <strong>Your access:</strong> when you first and last signed in, whether your
          request was approved, and when and by whom that was decided.
        </li>
        <li>
          <strong>Your searches:</strong> the exact text of each search you submit, linked to
          your account, with the time, how many results it returned and how long it took.
        </li>
      </ul>
      <p>
        Our servers and hosting provider also process technical details, such as your IP
        address, to deliver the site and keep it secure.
      </p>

      <h2>Property information</h2>
      <p>
        We show public records about homes: addresses, locations, sale prices and dates, and
        energy certificates. We don't show owners' or occupiers' names. Because a record
        relates to a particular home, it can still be personal data about the people who
        live there or own it.
      </p>
      <p>
        We get these records from HM Land Registry, the Energy Performance of Buildings
        Register and Ordnance Survey. See{" "}
        <Link to="/data-sources">Data sources and licences</Link>. If a record about your
        home is wrong, or you object to us showing it, email us. You may also need to ask
        the organisation that published it to correct the original.
      </p>

      <h2>Why we use it</h2>
      <LegalTable
        head={["Purpose", "Lawful basis"]}
        rows={[
          [
            "Signing you in, reviewing access requests and providing the site",
            "Contract: taking steps you ask for and providing the service",
          ],
          [
            "Recording searches to see what people look for and fix searches that fail",
            "Legitimate interests: improving the site",
          ],
          [
            "Showing property records",
            "Legitimate interests: helping people research a home before they buy",
          ],
          ["Keeping the site secure", "Legitimate interests: preventing misuse"],
          ["Google Analytics", "Consent, which you can withdraw at any time"],
        ]}
      />
      <p>
        We don't sell your data or use it for advertising. A person, not an automated
        system, decides whether to approve an access request. We may not write to tell you
        if a request is declined, but you can ask us.
      </p>

      <h2>Who receives it</h2>
      <ul>
        <li>
          <strong>Google</strong> provides sign-in and fonts, and analytics if you accept it.
          Your browser contacts Google directly for these, so Google receives your IP
          address. With analytics on, Google also receives the addresses and titles of the
          pages you visit, which can include your search text or a property's address.
        </li>
        <li>
          <strong>Railway</strong> hosts the site and its database.
        </li>
        <li>
          <strong>Discord</strong> carries a message to us with your name and email address
          when you first request access.
        </li>
      </ul>
      <p>
        "Open in Google Maps" links take you to Google with the property's location. We may
        also share data where the law requires it.
      </p>
      <p>
        These companies may process data outside the UK, including in the United States. When
        they do, the transfer must be covered by safeguards that UK law recognises, such as
        adequacy regulations or approved contract terms. Email us for details.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account and searches until you ask us to delete them or we no longer
        need them. Deleting your account also deletes its searches. The access request
        message in Discord is separate, and we delete that too when you ask.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask for a copy of your data, or ask us to correct it, delete it, restrict how
        we use it or move it elsewhere. You can object to anything we do on the basis of
        legitimate interests, and withdraw consent to analytics in{" "}
        <button type="button" className="link-button" onClick={openCookieSettings}>
          Cookie settings
        </button>
        . Email <ContactEmail />. It's free.
      </p>

      <h2>Complaints</h2>
      <p>
        If you're unhappy with how we've used your data, email <ContactEmail /> with "Data
        protection complaint" in the subject. We'll look into it and tell you the
        outcome. You can also complain to the{" "}
        <External href="https://ico.org.uk/make-a-complaint/">
          Information Commissioner's Office
        </External>
        .
      </p>
    </LegalPage>
  );
}

// ---- Cookies ------------------------------------------------------------------

const COOKIE_HEAD = ["Name", "What it does", "How long it lasts"];

export function CookiesPage() {
  return (
    <LegalPage title="Cookie policy">
      <p>
        Cookies and browser storage are small pieces of information a site keeps on your
        device. We use a few to make the site work, and Google Analytics only if you accept
        it.
      </p>
      <p>
        <button type="button" className="link-button" onClick={openCookieSettings}>
          Change your cookie settings
        </button>
      </p>

      <h2>Used to run the site</h2>
      <LegalTable
        head={COOKIE_HEAD}
        rows={[
          ["pd_session (cookie)", "Keeps you signed in", "30 days, or until you sign out"],
          [
            "lookbyb-cookie-consent (local storage)",
            "Remembers your choice about analytics",
            "Until you clear your browser's storage",
          ],
          [
            "pd:last-viewed-uprn (session storage)",
            "Marks the last property you opened when you go back to the list",
            "Until you close the tab",
          ],
          [
            "react-router-scroll-positions (session storage)",
            "Returns you to the same place on the page when you go back",
            "Until you close the tab",
          ],
          [
            "Google sign-in, such as g_state (cookies)",
            'Runs the "Continue with Google" button and remembers that you signed out',
            <>
              Set by Google. See{" "}
              <External href="https://policies.google.com/technologies/cookies">
                how Google uses cookies
              </External>
            </>,
          ],
        ]}
      />

      <h2>Analytics, only if you accept</h2>
      <LegalTable
        head={COOKIE_HEAD}
        rows={[
          [
            "_ga and _ga_* (cookies)",
            "Let Google Analytics tell visits apart, so we can see how the site is used",
            "Up to 2 years, or until you reject analytics",
          ],
        ]}
      />
      <p>
        We don't load Google Analytics until you accept. If you change your mind, we remove
        its cookies and stop loading it. We don't use advertising cookies.
      </p>
      <p>
        For how we use personal data, see our <Link to="/privacy">Privacy policy</Link>.
      </p>
    </LegalPage>
  );
}

// ---- Terms --------------------------------------------------------------------

export function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p>
        These terms apply when you use lookbyb, which is run by <OperatorName />. If you
        don't agree with them, please don't use the site. Questions? Email{" "}
        <ContactEmail />.
      </p>

      <h2>What the site is for</h2>
      <p>
        lookbyb brings together public records about homes in England and Wales to help you
        research a property. It isn't a valuation, a survey, or legal, financial or other
        professional advice. Before you make an offer or any other decision, do your own
        checks and take advice from a qualified professional, such as a surveyor or
        conveyancer.
      </p>

      <h2>How accurate it is</h2>
      <p>
        The records come from other organisations, and we can't promise they are complete,
        correct or current. In particular:
      </p>
      <ul>
        <li>some sales are never published, and records start in 1995</li>
        <li>new sales and certificates take time to appear</li>
        <li>
          we link sales to homes by comparing addresses, so a sale can be missing or linked
          to the wrong home. We label approximate matches
        </li>
        <li>an energy certificate describes a home on the day it was assessed</li>
      </ul>
      <p>
        Check anything important against the original record. If you spot a mistake, please
        tell us.
      </p>

      <h2>Your access</h2>
      <p>
        The site is invite-only. You need a Google account, and we decide whether to approve
        each request. Keep your account secure and don't let others use it. You can stop
        using the site at any time. We can suspend or remove access if you break these terms,
        or if we need to for security or legal reasons.
      </p>

      <h2>What you must not do</h2>
      <ul>
        <li>copy data in bulk, or use scrapers or other automated tools on the site</li>
        <li>use addresses or other records for direct marketing</li>
        <li>use the site to harass, track or identify the people connected to a home</li>
        <li>sell or republish the data in a way its licences don't allow</li>
        <li>try to get around our security, or disrupt the site</li>
        <li>break the law</li>
      </ul>

      <h2>Who owns what</h2>
      <p>
        We own, or have permission to use, the site's design, software and branding. The
        property records belong to their publishers and have their own terms. See{" "}
        <Link to="/data-sources">Data sources and licences</Link>. Nothing here limits rights
        those licences give you.
      </p>

      <h2>Our responsibility to you</h2>
      <p>
        Nothing in these terms limits our liability for death or personal injury caused by
        negligence, for fraud, or for anything else the law doesn't allow us to limit. If you
        are a consumer, your legal rights are not affected.
      </p>
      <p>Apart from that, we are not responsible for:</p>
      <ul>
        <li>losses we could not reasonably have foreseen when you used the site</li>
        <li>losses caused by errors or gaps in records published by others</li>
        <li>business losses, such as lost profit or opportunity</li>
        <li>the site being unavailable</li>
        <li>other sites we link to</li>
      </ul>

      <h2>Changes</h2>
      <p>
        We may change the site or these terms. We'll post the new terms here with a new date,
        and tell you about important changes where we reasonably can.
      </p>

      <h2>The law that applies</h2>
      <p>
        The law of England and Wales applies to these terms, and its courts can decide any
        dispute. If you are a consumer living in Scotland or Northern Ireland, you can also
        bring a claim in your local courts.
      </p>
    </LegalPage>
  );
}

// ---- Data sources -------------------------------------------------------------

function OpenGovernmentLicence() {
  return (
    <External href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">
      Open Government Licence v3.0
    </External>
  );
}

export function DataSourcesPage() {
  return (
    <LegalPage title="Data sources and licences">
      <p>
        lookbyb combines three public datasets. Their publishers don't endorse this site, and
        any mistakes in how we have linked the records are ours.
      </p>

      <h2>Sale prices</h2>
      <p>
        From HM Land Registry's{" "}
        <External href="https://www.gov.uk/government/statistical-data-sets/price-paid-data-downloads">
          Price Paid Data
        </External>
        .
      </p>
      {/* Attribution wording set by HM Land Registry, including the year. */}
      <p>
        Contains HM Land Registry data © Crown copyright and database right 2021. This data
        is licensed under the <OpenGovernmentLicence />.
      </p>
      <p>
        Sale addresses include Royal Mail and Ordnance Survey data. They may be used for
        personal or non-commercial purposes, or displayed to provide residential property
        price information services. For any other use, contact Royal Mail at{" "}
        <a href="mailto:address.management@royalmail.com">address.management@royalmail.com</a>.
      </p>

      <h2>Locations and UPRNs</h2>
      <p>
        From Ordnance Survey's{" "}
        <External href="https://www.ordnancesurvey.co.uk/products/os-open-uprn">
          OS Open UPRN
        </External>
        .
      </p>
      <p>
        Contains OS data © Crown copyright and database right 2026. Licensed under the{" "}
        <OpenGovernmentLicence />.
      </p>

      <h2>Energy certificates</h2>
      <p>
        From the Ministry of Housing, Communities and Local Government's{" "}
        <External href="https://get-energy-performance-data.communities.gov.uk/">
          energy performance of buildings data
        </External>
        .
      </p>
      <p>
        All fields except the address and postcode are licensed under the{" "}
        <OpenGovernmentLicence />. The address and postcode fields are covered by the notice
        below.
      </p>

      {/* MHCLG requires a copy of this notice wherever EPC addresses are shared.
          Copied from its /guidance/licensing-restrictions page: don't reword it. */}
      <section className="legal__notice" aria-labelledby="epc-notice">
        <h3 id="epc-notice">
          Ordnance Survey and Royal Mail Copyright and Database Right Notice
        </h3>
        <p>
          This data contains address data (address 1, address 2, address 3, postcode –
          processed against Ordnance Survey’s Address Base Premium product, which
          incorporates Royal Mail’s PAF® database (Address Data).
        </p>
        <p>
          MHCLG has published the address data with the consent of Ordnance Survey and Royal
          Mail Group Limited;
        </p>
        <p>
          Ordnance Survey and Royal Mail Group Limited reserve all their respective
          copyright, database rights, trademarks and other intellectual property rights.
        </p>
        <p>
          Ordnance Survey and Royal Mail Group Limited permit the use of ‘address data’
          solely for specific purposes related to the energy performance of buildings which
          are as follows:
        </p>
        <ul>
          <li>
            The effective management of properties in the private or public sector with a view
            to promoting energy efficiency (through consideration of factors such as patterns
            of use, maintenance, repairs, improvements and upgrades of building structure or
            energy using systems).
          </li>
          <li>
            Research to provide data, analysis and statistics intended to improve the
            understanding of energy efficiency of buildings or to facilitate innovation and
            improvement in use, design, materials and equipment to this end.
          </li>
          <li>
            Research into the effectiveness or impact of energy efficiency improvements
            including those delivered through Government or other energy improvement
            programmes.
          </li>
          <li>
            Promoting and marketing energy efficiency improvements that may be made through a
            government energy efficiency programme or initiative.
          </li>
          <li>
            Promotion and better understanding of the current energy efficiency of buildings
            and potential improvement in the building sale or rental markets and/or by
            building occupiers or users.
          </li>
          <li>
            To enable enforcement authorities to carry out enforcement duties as required by
            the Energy Performance of Buildings Regulations (England and Wales) 2012 (SI
            2012/3118).
          </li>
          <li>
            By local authorities in the exercise of their duties under section 91 of the
            Building Act 1984, or an approved inspector for the purposes of the inspector’s
            functions under Part 2 of the Building Act 1984.
          </li>
          <li>
            For the prevention or detection of crime, the apprehension or prosecution of
            alleged offenders, any proceedings in a court or tribunal or complying with an
            order or a court or a tribunal.
          </li>
        </ul>
        <p>
          In addition to the purposes set out above there are certain exceptions to copyright
          which permit you to use copyrighted material for specific and limited purposes.
          These include non-commercial research and private study, subject to compliance with
          certain conditions. Further information about these exceptions can be found{" "}
          <External href="https://www.gov.uk/guidance/exceptions-to-copyright">here</External>.
        </p>
        <p>
          Where you publish or otherwise share address data with any other person for any of
          the purposes permitted under this copyright and database right notice, you must
          include a copy of this copyright and database right notice with the data.
        </p>
        <p>
          Any use of address data which is not specified in this notice or covered by one of
          the copyright exceptions requires an appropriate licence from Ordnance Survey. You
          can contact Ordnance Survey at PricingLicensing@os.uk and/or Royal Mail Group
          Limited (address.management@royalmail.com).
        </p>
        <p>
          By using address data on this website, you will be taken to agree to the terms set
          out in this copyright and database right notice.
        </p>
        <p>
          Failure to comply with this copyright and database right notice may lead to
          Ordnance Survey and/or Royal Mail Group Limited taking legal action against you.
        </p>
      </section>
    </LegalPage>
  );
}
