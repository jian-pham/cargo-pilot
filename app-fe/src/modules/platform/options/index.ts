import { opened, type Page } from '@/common/navigation/page';
import { OptionsScreen } from './screens/OptionsScreen';
import { backupListQuery, backupQuery, logicQuery, optionsQuery } from './queries';

export const options: Page = {
  component: OptionsScreen,
  queries: (get, _, search) => [optionsQuery(get), logicQuery(get), backupListQuery(get), ...opened(search, (id) => backupQuery(get, id))],
};
