import React from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import type { Client } from './../types/Client';
import { ClientService } from './../service/ClientService';
import * as Yup from 'yup';

const ClientSchema = Yup.object().shape({
  nit: Yup.string().required('Required'),
  name: Yup.string().required('Required'),
  isPyme: Yup.boolean().required(),
});

export const ClientForm: React.FC = () => {
  const initialValues: Client = {
    nit: '',
    name: '',
    isPyme: false,
  };

  const handleSubmit = async (values: Client) => {
    try {
      await ClientService.save(values);
      alert('Client saved successfully ✔️');
    } catch (error) {
      alert('Error on save client ❗');
      console.error(error);
    }
  };

  return (
    <div>
      <h2>Create Client</h2>
      <Formik
        initialValues={initialValues}
        validationSchema={ClientSchema}
        onSubmit={handleSubmit}
      >
        {() => (
          <Form>
            <div>
              <label>NIT:</label>
              <Field name="nit" type="text" />
              <ErrorMessage name="nit" component="div" />
            </div>
            <div>
              <label>Name:</label>
              <Field name="name" type="text" />
              <ErrorMessage name="name" component="div" />
            </div>
            <div>
              <label>¿It´s PyME?</label>
              <Field name="isPyme" type="checkbox" />
            </div>
            <button type="submit">Create</button>
          </Form>
        )}
      </Formik>
    </div>
  );
};
