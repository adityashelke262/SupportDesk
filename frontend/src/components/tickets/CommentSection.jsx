import { useCallback } from 'react';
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
import TimeAgo from '../common/TimeAgo.jsx';

function Comment({ comment: { author, message, createdAt } }) {
  const isStaff = author.role !== ROLES.CUSTOMER;
  return (
    <li className="comment">
      <Avatar name={author.name} />
      <div className={`comment__body${isStaff ? ' comment__body--staff' : ''}`}>
        <p className="comment__meta">
          <strong>{author.name}</strong> {ROLE_LABELS[author.role]} · <TimeAgo value={createdAt} />
        </p>
        <p className="prose">{message}</p>
      </div>
    </li>
  );
}

function ReplyForm({ ticketId, onAdded }) {
  const { field, handleSubmit, submitError, isSubmitting, reset } = useForm({
    initialValues: { message: '' },
    validate: validateComment,
    async onSubmit({ message }) {
      onAdded(await addComment(ticketId, message));
      reset();
    },
  });

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {submitError && <ErrorMessage message={submitError} />}
      <FormField label="Your reply" as="textarea" rows={3} {...field('message')} />
      <div className="form__actions">
        <Button type="submit" isLoading={isSubmitting}>
          Send reply
        </Button>
      </div>
    </form>
  );
}

export default function CommentSection({ ticketId, canReply }) {
  const request = useFetch(useCallback(() => listComments(ticketId), [ticketId]));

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
              <ReplyForm
                ticketId={ticketId}
                onAdded={(comment) => request.setData((current) => [...current, comment])}
              />
            )}
          </>
        )}
      </AsyncContent>
    </Panel>
  );
}
