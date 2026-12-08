import { Link } from 'wouter';
import { v3img } from '@/lib/v3/assets';
import { useNewsletterForm } from '@/hooks/useNewsletterForm';

export default function FooterV3() {
  const { email, setEmail, state, isSubmitting, onSubmit } = useNewsletterForm('footer-newsletter');
  const isError =
    state.status === 'validation_error' ||
    state.status === 'rate_limited' ||
    state.status === 'network_error';

  return (
    <footer className="ft">
      {' '}
      <div className="ft-inner">
        {' '}
        <div className="ft-top">
          {' '}
          <div className="ft-brand">
            {' '}
            <Link className="ft-logo" aria-label="GeniusPayHR home" href="/">
              {' '}
              <img src={v3img('geniuspayhr-logo-full.png')} alt="GeniusPayHR" />{' '}
            </Link>{' '}
            <p>
              {'Streamline • Simplify • Succeed. The definitive HRMS & Payroll solution for modern Indian enterprises. '}
            </p>{' '}
            <form
              className="ft-form"
              id="newsletterForm"
              noValidate
              onSubmit={onSubmit}
              data-entry-point="footer-newsletter"
            >
              {' '}
              <label className="ft-field">
                {' '}
                <i className="bi bi-envelope" />{' '}
                <input
                  type="email"
                  id="newsletterEmail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Email address"
                  disabled={isSubmitting}
                  required
                />{' '}
              </label>{' '}
              <button
                type="submit"
                className="ft-send"
                aria-label="Subscribe"
                disabled={isSubmitting}
                data-testid="button-footer-newsletter"
              >
                <i className="bi bi-send" />
              </button>{' '}
            </form>
            {state.message && (
              <p
                role={isError ? 'alert' : 'status'}
                aria-live="polite"
                data-testid="status-footer-newsletter"
                style={{
                  marginTop: '10px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: isError ? '#b42318' : '#027a48',
                }}
              >
                {state.message}
              </p>
            )}
            {' '}
          </div>{' '}
          <nav className="ft-col" aria-label="Product">
            {' '}
            <h6>{'Product'}</h6>{' '}
            <ul>
              {' '}
              <li><Link href="/modules">{'Core HR'}</Link></li>{' '}
              <li><Link href="/modules">{'Payroll Processing'}</Link></li>{' '}
              <li><Link href="/modules">{'Time & Attendance'}</Link></li>{' '}
              <li><Link href="/modules">{'Leave'}</Link></li>{' '}
            </ul>{' '}
          </nav>{' '}
          <nav className="ft-col" aria-label="Solutions and company">
            {' '}
            <h6>{'Solutions/Company'}</h6>{' '}
            <ul>
              {' '}
              <li><Link href="/modules/hr">{'For HR Leaders'}</Link></li>{' '}
              <li><Link href="/modules/cfo">{'For CFOs'}</Link></li>{' '}
              <li><Link href="/contact">{'About Us'}</Link></li>{' '}
              <li><Link href="/contact">{'Contact Sales'}</Link></li>{' '}
            </ul>{' '}
          </nav>{' '}
          <nav className="ft-col" aria-label="Resources and legal">
            {' '}
            <h6>{'Resources & Legal'}</h6>{' '}
            <ul>
              {' '}
              <li><Link href="/resources">{'Case Studies'}</Link></li>{' '}
              <li><Link href="/resources">{'HR Guides'}</Link></li>{' '}
              <li><Link href="/privacy">{'Privacy Policy'}</Link></li>{' '}
              <li><Link href="/terms">{'Terms of Service'}</Link></li>{' '}
            </ul>{' '}
          </nav>{' '}
        </div>{' '}
        <div className="ft-bottom">
          {' '}
          <span>{'© 2026 Genius HRTech Limited. All rights reserved.'}</span>{' '}
          <div className="ft-social">
            {' '}
            <a className="in" aria-label="LinkedIn" href="#"><i className="bi bi-linkedin" /></a>{' '}
            <a className="fb" aria-label="Facebook" href="#"><i className="bi bi-facebook" /></a>{' '}
            <a className="ig" aria-label="Instagram" href="#"><i className="bi bi-instagram" /></a>{' '}
            <a className="x" aria-label="X" href="#"><i className="bi bi-twitter-x" /></a>{' '}
            <a className="yt" aria-label="YouTube" href="#"><i className="bi bi-youtube" /></a>{' '}
          </div>{' '}
        </div>{' '}
      </div>{' '}
    </footer>
  );
}
