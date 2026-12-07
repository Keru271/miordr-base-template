import { getTheme } from '@/lib/api/theme';
import MaintenanceView from '@/components/theme/MaintenanceView';

export const dynamic = 'force-dynamic';

export default async function MaintenancePage() {
  const theme = await getTheme();
  return <MaintenanceView theme={theme} />;
}
