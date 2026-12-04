import { FoodRain } from './FoodRain';

interface Props {
  title: string;
  text?: string;
  action?: { label: string; onClick: () => void };
  link?: { label: string; href: string };
}

/** Full-screen message: loading, sign-in, errors. */
export function Splash({ title, text, action, link }: Props) {
  return (
    <div className="stage">
      <div className="phone theme-intro">
        <FoodRain />
        <div className="splash">
          <div className="splash-logo" aria-hidden="true">🥡</div>
          <h1 className="splash-title">{title}</h1>
          {text && <p className="splash-text">{text}</p>}
          {action && <button className="btn btn-dark" onClick={action.onClick}>{action.label}</button>}
          {link && <a className="splash-link" href={link.href}>{link.label}</a>}
          {!text && !action && <div className="loader" aria-label="Loading" />}
        </div>
      </div>
    </div>
  );
}
