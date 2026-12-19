import { useState } from 'react';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import Button from '../../components/common/Button.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import FormField from '../../components/common/FormField.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import PriorityBadge from '../../components/tickets/PriorityBadge.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { useForm } from '../../hooks/useForm.js';
import { listPolicies, updatePolicy } from '../../services/slaService.js';
import { validateSla } from '../../utils/validation.js';

function PolicyForm({ policy }) {
  const [isSaved, setIsSaved] = useState(false);
  const { field, handleSubmit, submitError, isSubmitting } = useForm({
    initialValues: {
      responseHours: String(policy.responseHours),
      resolutionHours: String(policy.resolutionHours),
    },
    validate: validateSla,
    async onSubmit({ responseHours, resolutionHours }) {
      await updatePolicy(policy.priority, {
        responseHours: Number(responseHours),
        resolutionHours: Number(resolutionHours),
      });
      setIsSaved(true);
    },
  });
  const hours = { type: 'number', min: 1, max: 720, step: 1 };

  return (
    <form
      className="panel form"
      aria-label={`${policy.priority} priority`}
      onSubmit={handleSubmit}
      onChange={() => setIsSaved(false)}
      noValidate
    >
      <div>
        <PriorityBadge priority={policy.priority} />
      </div>
      {submitError && <ErrorMessage message={submitError} />}
      <div className="form__row">
        <FormField label="First response (hours)" {...hours} {...field('responseHours')} />
        <FormField label="Resolution (hours)" {...hours} {...field('resolutionHours')} />
      </div>
      <div className="form__actions">
        <span className="form__saved" role="status">
          {isSaved && 'Saved'}
        </span>
        <Button type="submit" variant="secondary" isLoading={isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
}

export default function SlaTargets() {
  const request = useFetch(listPolicies);

  return (
    <>
      <PageHeader
        title="SLA targets"
        subtitle="How fast each priority must be answered and resolved. The clock runs day and night."
      />
      <p className="notice">
        New targets apply to new tickets, and when a ticket is reopened or its priority changes.
        Existing deadlines stay as they were promised.
      </p>
      <AsyncContent request={request}>
        {(policies) => (
          <div className="panel-grid">
            {policies.toReversed().map((policy) => (
              <PolicyForm key={policy.priority} policy={policy} />
            ))}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
