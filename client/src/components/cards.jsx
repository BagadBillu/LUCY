// Cards that appear on more than one page.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cardDate } from '../lib/format.js';
import Icon from './Icon.jsx';
import { Out } from './ui.jsx';

export function ServiceCard({ service, n }) {
  return (
    <div className="svc">
      <div className="svc-ic"><Icon name={service.icon} size={32} /></div>
      <h3>{service.name}</h3>
      <p className="svc-text">{service.short}</p>
      <Link to={`/${service.slug}`} className="svc-more">Learn More<span className="sr"> about {service.name}</span><Icon name="chevron-right" size={16} /></Link>
      <span className="svc-n" aria-hidden="true">{String(n).padStart(2, '0')}.</span>
    </div>
  );
}

export const When = ({ date, className = '' }) => <span className={`when ${className}`}><Icon name="day-fill" size={16} />{cardDate(date)}</span>;

export function BlogCard({ post, small }) {
  return (
    <Link to={`/${post.slug}`} className={`blog ${small ? 'small' : ''}`} lang={post.lang}>
      <div className="blog-pic">{post.image && <img src={post.image} alt="" loading="lazy" />}<i /><When date={post.date} /></div>
      <div className="blog-body">
        {small ? <p className="bold clamp" style={{ '--lines': 2 }}>{post.title}</p> : <h4 className="clamp" style={{ '--lines': 2 }}>{post.title}</h4>}
        <p className="clamp">{post.summary}</p>
        <span className="blog-more" lang="en">Read insights<Icon name="go" size={18} /></span>
      </div>
    </Link>
  );
}

// News pictures live on the publisher's website. If one does not load, a plain tile is shown.
export function NewsPic({ src }) {
  const [bad, setBad] = useState(false);
  return <div className="news-pic">{src && !bad ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} /> : <Icon name="newspaper" size={40} />}</div>;
}
export function NewsCard({ item, kind = 'card' }) {
  return (
    <article className={`news ${kind}`}>
      <NewsPic src={item.image} />
      <div className="news-body">
        <When date={item.date} />
        <h3 className="clamp">{item.title}</h3>
        {item.summary && <p className="clamp news-sum">{item.summary}</p>}
        <Out to={item.link} className="more">Read More<span className="sr"> about {item.title}</span><Icon name="go" size={16} /></Out>
        {kind === 'card' && item.source && <span className="hint">{item.source}</span>}
      </div>
    </article>
  );
}

export function InfoCard({ icon, title, text }) {
  return <div className="info-card">{icon && <span className="info-ic"><Icon name={icon} size={24} /></span>}<h6>{title}</h6><p>{text}</p></div>;
}
