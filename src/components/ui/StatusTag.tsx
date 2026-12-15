import React from 'react';
import { Check, Clock, X } from 'lucide-react';
import type { ApplicationStatus, ExemptionStatus } from '../../types';
import { Tag } from './Tag';

const ICON = 'h-4 w-4';

/** Tek bir dersin muafiyet kararı. */
export const ExemptionTag: React.FC<{ status: ExemptionStatus }> = ({ status }) => {
  switch (status) {
    case 'PASSED':
      return <Tag tone="ok" icon={<Check className={ICON} />}>Muaf (Kabul)</Tag>;
    case 'FAILED':
      return <Tag tone="bad" icon={<X className={ICON} />}>Reddedildi</Tag>;
    case 'PENDING':
    default:
      return <Tag tone="wait" icon={<Clock className={ICON} />}>İnceleniyor</Tag>;
  }
};

/** Başvurunun genel durumu. */
export const ApplicationTag: React.FC<{ status: ApplicationStatus; pendingLabel?: string }> = ({
  status,
  pendingLabel = 'Beklemede',
}) =>
  status === 'CONCLUDED' ? (
    <Tag tone="ok" icon={<Check className={ICON} />}>Sonuçlandı</Tag>
  ) : (
    <Tag tone="wait" icon={<Clock className={ICON} />}>{pendingLabel}</Tag>
  );
