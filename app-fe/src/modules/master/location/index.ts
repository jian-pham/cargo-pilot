import { opened, type Page } from '@/common/navigation/page';
import { settingsQuery } from '@/common/settings/queries';
import { NewLocation } from './components/LocationForm';
import { LocationList } from './screens/LocationList';
import { locationListQuery, locationQuery, parseLocationSearch } from './queries';

export const locations: Page = {
  component: LocationList,
  names: 'location',
  form: NewLocation,
  queries: (get, _, search) => [locationListQuery(get, parseLocationSearch(search)), settingsQuery(get, 'MDM_LOC_LCN'), ...opened(search, (id) => locationQuery(get, id))],
};
