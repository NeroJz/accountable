import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { Field, Segmented, SelectField, TextArea, TextInput } from './fields'

const stages = [
  { value: 'lead', label: 'Lead' },
  { value: 'won', label: 'Won' },
]

test('a field labels its input and shows an error in plain words', () => {
  render(
    <>
      <Field label="Title" htmlFor="title" required error="Title is required">
        <TextInput id="title" />
      </Field>
      <Field label="Notes" htmlFor="notes">
        <TextArea id="notes" />
      </Field>
    </>,
  )
  expect(screen.getByRole('textbox', { name: 'Title' })).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('Title is required')
  expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('rows', '3')
  expect(screen.getAllByRole('alert')).toHaveLength(1)
})

function StageSelect({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('lead')
  return (
    <Field label="Stage" htmlFor="stage">
      <SelectField
        id="stage"
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
        options={stages}
      />
    </Field>
  )
}

test('a select shows the current option and changes on choosing another', async () => {
  const onChange = vi.fn()
  render(<StageSelect onChange={onChange} />)
  const select = screen.getByRole('combobox', { name: 'Stage' })
  expect(select).toHaveTextContent('Lead')
  await userEvent.click(select)
  await userEvent.click(screen.getByRole('option', { name: 'Won' }))
  expect(onChange).toHaveBeenCalledWith('won')
  expect(select).toHaveTextContent('Won')
})

test('segmented options mark the chosen one and report a new choice', async () => {
  const onChange = vi.fn()
  render(<Segmented label="Status" value="lead" onChange={onChange} options={stages} />)
  expect(screen.getByRole('radiogroup', { name: 'Status' })).toBeInTheDocument()
  expect(screen.getByRole('radio', { name: 'Lead' })).toBeChecked()
  expect(screen.getByRole('radio', { name: 'Won' })).not.toBeChecked()
  await userEvent.click(screen.getByRole('radio', { name: 'Won' }))
  expect(onChange).toHaveBeenCalledWith('won')
})
