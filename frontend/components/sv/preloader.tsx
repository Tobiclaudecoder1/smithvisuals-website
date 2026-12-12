/* eslint-disable @next/next/no-img-element */
import PreloaderBehavior from "./behaviors/preloader";

const SESSION_KEY = "smithVisualsPreloaderShown";

// Läuft vor dem ersten Paint: beim zweiten Seitenaufruf der Sitzung bleibt der
// Preloader per Klasse ausgeblendet (Original: build.sh, sessionStorage).
const ONCE_SCRIPT = `(function(){try{if(sessionStorage.getItem("${SESSION_KEY}")==="1"){document.documentElement.classList.add("sv-preloaded")}else{sessionStorage.setItem("${SESSION_KEY}","1")}}catch(e){}})();`;

/** Preloader aus dem Entwurf (sections/preloader.html + js/preloader.js). */
export function SvPreloader() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE_SCRIPT }} />
      <div id="preloader" className="preloader" suppressHydrationWarning>
        <div className="preloader__content">
          <div className="preloader__icon">
            <img src="/assets/logo-2/logo-2.svg" alt="Smith Visuals Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} width={1280} height={1280} />
          </div>
          <div className="preloader__text-container">
            <span className="preloader__text preloader__text--smith" id="preloader-smith" />
            <span className="preloader__text preloader__text--visuals" id="preloader-visuals" />
            <span className="preloader__dots" id="preloader-dots" />
          </div>
        </div>
      </div>
      <PreloaderBehavior />
    </>
  );
}
