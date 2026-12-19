import { useForm } from '../../hooks/useForm.js';
import { CATEGORIES, PRIORITIES } from '../../utils/constants.js';
import { validateTicket } from '../../utils/validation.js';
import Button from '../common/Button.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import FormField from '../common/FormField.jsx';
import CustomerPicker from './CustomerPicker.jsx';

const EMPTY = { title: '', description: '', category: '', priority: 'Medium' };

// Creates a ticket, or edits one when `ticket` is given. Priority is chosen only at creation.
// Staff also choose the customer (`needsCustomer`).
export default function TicketForm({ ticket, needsCustomer, submitLabel, onSubmit, onCancel }) {
  const initialValues = ticket
    ? { title: ticket.title, description: ticket.description, category: ticket.category }
    : { ...EMPTY, ...(needsCustomer && { customerId: '' }) };
  const { field, handleSubmit, submitError, isSubmitting } = useForm({
    initialValues,
    validate: validateTicket,
    onSubmit,
  });

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {submitError && <ErrorMessage message={submitError} />}
      {needsCustomer && <CustomerPicker {...field('customerId')} />}
      <FormField label="Title" hint="Summarise the problem in one line" {...field('title')} />
      <div className="form__row">
        <FormField label="Category" as="select" {...field('category')}>
          <option value="">Choose a category</option>
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </FormField>
        {!ticket && (
          <FormField label="Priority" as="select" {...field('priority')}>
            {PRIORITIES.map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </FormField>
        )}
      </div>
      <FormField
        label="Description"
        as="textarea"
        rows={7}
        hint="What happened, and what did you expect?"
        {...field('description')}
      />
      <div className="form__actions">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
