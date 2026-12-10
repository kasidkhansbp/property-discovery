// The "lookbyb" wordmark. The "oo" is the same pair of eyes as the house's
// (HouseAnimation.tsx): same shape, same opening animation (.house__eyes in
// styles.css). Screen readers get the plain name.

export function Wordmark() {
  return (
    <span className="appnav__wordmark" role="img" aria-label="lookbyb">
      l
      <svg className="wordmark__eyes" viewBox="0 0 35 22" aria-hidden="true" focusable="false">
        <g className="house__eyes">
          <ellipse cx="8" cy="11" rx="8" ry="11" />
          <ellipse cx="27" cy="11" rx="8" ry="11" />
          <circle className="house__glint" cx="11" cy="6" r="3" />
          <circle className="house__glint" cx="30" cy="6" r="3" />
        </g>
      </svg>
      kbyb
    </span>
  );
}
