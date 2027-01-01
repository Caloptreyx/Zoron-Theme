import { z } from 'zod';
import { useUserSetting } from '@/lib/userSettings.ts';

const SERVER_SELECT_SHOW_OTHERS_KEY = 'server_select::show_others';
const SERVER_LIST_SHOW_OTHERS_KEY = 'dashboard::server_list_show_others';
const serverShowOthersSchema = z.boolean();

export function useServerListShowOthers() {
  const [selectShowOthers, setSelectShowOthers] = useUserSetting(
    SERVER_SELECT_SHOW_OTHERS_KEY,
    serverShowOthersSchema,
    false,
  );
  const [listShowOthers] = useUserSetting(SERVER_LIST_SHOW_OTHERS_KEY, serverShowOthersSchema, false);

  return [selectShowOthers || listShowOthers, setSelectShowOthers] as const;
}
