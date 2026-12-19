import { Lock } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useFetch } from '../../hooks/useFetch.js';
import { useForm } from '../../hooks/useForm.js';
import { addComment, listComments } from '../../services/ticketService.js';
import { ROLES, ROLE_LABELS } from '../../utils/constants.js';
import { validateComment } from '../../utils/validation.js';
import AsyncContent from '../common/AsyncContent.jsx';
import Avatar from '../common/Avatar.jsx';
import Button from '../common/Button.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import FormField from '../common/FormField.jsx';
import Panel from '../common/Panel.jsx';
import Segmented from '../common/Segmented.jsx';
import TimeAgo from '../common/TimeAgo.jsx';

const MODES = [
  { value: 'reply', label: 'Reply to customer' },
  { value: 'note', label: 'Internal note' },
];

function bubbleStyle({ isInternal, author }) {
  if (isInternal) return 'note';
  return author.role === ROLES.CUSTOMER ? 'customer' : 'staff';
}

function Comment({ comment }) {
  const { author, message, createdAt, isInternal } = comment;
  return (
    <li className="comment">
      <Avatar name={author.name} />
      <div className={`comment__body comment__body--${bubbleStyle(comment)}`}>
        <p className="comment__meta">
          <strong>{author.name}</strong> {ROLE_LABELS[author.role]} · <TimeAgo value={createdAt} />
          {isInternal && (
            <span className="comment__label">
              <Lock size={12} aria-hidden="true" /> Internal note
            </span>
          )}
        </p>
        <p className="prose">{message}</p>
      </div>
    </li>
  );
}

function CommentForm({ ticketId, canWriteNotes, onAdded }) {
  const [mode, setMode] = useState('reply');
  const isInternal = mode === 'note';
  const { field, handleSubmit, submitError, isSubmitting, reset } = useForm({
    initialValues: { message: '' },
    validate: validateComment,
    async onSubmit({ message }) {
      onAdded(await addComment(ticketId, { message, isInternal }));
      reset();
    },
  });

  return (
    <form
      className={`form composer${isInternal ? ' composer--note' : ''}`}
      onSubmit={handleSubmit}
      noValidate
    >
      {canWriteNotes && (
        <Segmented label="Message type" options={MODES} value={mode} onChange={setMode} />
      )}
      {submitError && <ErrorMessage message={submitError} />}
      <FormField
        label={isInternal ? 'Your internal note' : 'Your reply'}
        hint={isInternal ? 'Only agents and administrators can read this.' : undefined}
        as="textarea"
        rows={3}
        {...field('message')}
      />
      <div className="form__actions">
        <Button type="submit" isLoading={isSubmitting}>
          {isInternal ? 'Add note' : 'Send reply'}
        </Button>
      </div>
    </form>
  );
}

export default function CommentSection({ ticketId, canReply, canWriteNotes, onReplied }) {
  const request = useFetch(useCallback(() => listComments(ticketId), [ticketId]));

  function handleAdded(comment) {
    request.setData((current) => [...current, comment]);
    // A reply can complete the first response target, so the ticket must be read again.
    if (!comment.isInternal) onReplied();
  }

  return (
    <Panel title="Conversation">
      <AsyncContent request={request}>
        {(comments) => (
          <>
            {comments.length === 0 && <p className="muted">No replies yet.</p>}
            <ul className="comment-list">
              {comments.map((comment) => (
                <Comment key={comment._id} comment={comment} />
              ))}
            </ul>
            {canReply && (
              <CommentForm
                ticketId={ticketId}
                canWriteNotes={canWriteNotes}
                onAdded={handleAdded}
              />
            )}
          </>
        )}
      </AsyncContent>
    </Panel>
  );
}
