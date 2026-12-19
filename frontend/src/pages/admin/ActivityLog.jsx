import { useCallback } from 'react';
import PagedList from '../../components/common/PagedList.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import ActivityFeed from '../../components/dashboard/ActivityFeed.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { useListParams } from '../../hooks/useListParams.js';
import { listActivity } from '../../services/insightService.js';

const NO_FILTERS = {};
// The API goes no further back than this.
const LAST_PAGE = 200;

export default function ActivityLog() {
  const list = useListParams(NO_FILTERS);
  const page = Math.min(list.params.page, LAST_PAGE);
  const request = useFetch(
    useCallback(() => listActivity({ page }), [page]),
    { keepPrevious: true },
  );

  return (
    <>
      <PageHeader title="Activity" subtitle="Every change and reply, newest first" />
      <PagedList
        request={request}
        list={list}
        noun="events"
        emptyMessage="Nothing has happened yet."
      >
        {(entries) => (
          <div className="panel">
            <ActivityFeed entries={entries} />
          </div>
        )}
      </PagedList>
    </>
  );
}
