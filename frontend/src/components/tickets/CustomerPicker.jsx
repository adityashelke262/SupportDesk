import { useCallback, useState } from 'react';
import { useDebounced } from '../../hooks/useDebounced.js';
import { useFetch } from '../../hooks/useFetch.js';
import { listCustomers } from '../../services/userService.js';
import FormField from '../common/FormField.jsx';

// Staff choose the customer a ticket is for. The search narrows the list below it.
export default function CustomerPicker({ value, onChange, ...field }) {
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState(null);
  const search = useDebounced(text.trim());
  const request = useFetch(
    useCallback(() => listCustomers(search), [search]),
    { keepPrevious: true },
  );

  const found = request.data ?? [];
  // The chosen customer stays in the list even when a later search does not match them.
  const isListed = !chosen || found.some((customer) => customer._id === chosen._id);
  const customers = isListed ? found : [chosen, ...found];

  function handleChange(event) {
    setChosen(customers.find((customer) => customer._id === event.target.value) ?? null);
    onChange(event);
  }

  return (
    <div className="form__row">
      <FormField
        label="Find customer"
        type="search"
        placeholder="Name or email"
        maxLength={100}
        value={text}
        error={request.error?.message}
        onChange={(event) => setText(event.target.value)}
      />
      <FormField label="Customer" as="select" value={value} onChange={handleChange} {...field}>
        <option value="">
          {request.data?.length === 0 ? 'No customer found' : 'Choose a customer'}
        </option>
        {customers.map((customer) => (
          <option key={customer._id} value={customer._id}>
            {customer.name} ({customer.email})
          </option>
        ))}
      </FormField>
    </div>
  );
}
