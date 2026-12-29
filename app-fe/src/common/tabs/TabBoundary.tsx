'use client';
import { useTranslations } from 'next-intl';
import { Component, type ReactNode } from 'react';
import { StatePage } from '@/common/components/feedback/StatePage';
import { reportError } from '@/common/failures/report';
import { Button } from '@/common/ui/button';

type Props = { path: string; onCrash?: () => void; /** Asks for its data again and draws the tab anew: the same data might fail again. */ onAgain: () => void; children: ReactNode };

/** Around the screen of one tab. When our own code fails in it, only this tab is lost. A class, because React has no hook for this. */
export class TabBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    reportError(error, 'tab', this.props.path);
    this.props.onCrash?.();
  }

  render() {
    return this.state.failed ? <Crashed onAgain={this.props.onAgain} /> : this.props.children;
  }
}

function Crashed({ onAgain }: { onAgain: () => void }) {
  const t = useTranslations('failures');
  return <StatePage testId="screen-crashed" failed title={t('crashed')} text={t('crashedText')}><Button data-testid="action-open-again" onClick={onAgain}>{t('openAgain')}</Button></StatePage>;
}
