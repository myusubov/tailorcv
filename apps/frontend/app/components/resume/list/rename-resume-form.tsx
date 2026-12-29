import { useId } from 'react';
import {
  Button,
  FieldError,
  Form,
  Input,
  Label,
  Modal,
  TextField,
} from '@heroui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  updateResumeRequestBodySchema,
  type UpdateResumeRequestBody,
} from 'shared';
import { Controller, useForm } from 'react-hook-form';

type RenameResumeFormProps = {
  name: string;
  onSubmit: (body: UpdateResumeRequestBody) => void;
};

/**
 * Renders the rename dialog's field and buttons, and submits only a valid,
 * trimmed name. Later changes to `name` are ignored.
 */
export function RenameResumeForm({ name, onSubmit }: RenameResumeFormProps) {
  // The submit button sits in the footer, outside the form element.
  const formId = useId();
  const { control, handleSubmit } = useForm<UpdateResumeRequestBody>({
    resolver: zodResolver(updateResumeRequestBodySchema),
    defaultValues: { name },
    mode: 'onChange',
  });

  return (
    <>
      <Modal.Body>
        <Form id={formId} onSubmit={handleSubmit(onSubmit)}>
          <Controller
            name="name"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                autoFocus
                isInvalid={!!fieldState.error}
                variant="secondary"
              >
                <Label className="sr-only">Name</Label>
                <Input
                  {...field}
                  onFocus={(event) => {
                    const { length } = event.currentTarget.value;
                    event.currentTarget.setSelectionRange(length, length);
                  }}
                />
                {fieldState.error ? (
                  <FieldError>{fieldState.error.message}</FieldError>
                ) : null}
              </TextField>
            )}
          />
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button slot="close" variant="secondary">
          Cancel
        </Button>
        <Button type="submit" form={formId}>
          Save
        </Button>
      </Modal.Footer>
    </>
  );
}
