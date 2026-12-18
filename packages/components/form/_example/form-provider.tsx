import React, { useState } from 'react';
import { Button, Dialog, Form, Input, MessagePlugin, Select, Space } from 'tdesign-react';

import type { SelectProps } from 'tdesign-react';

const { FormItem } = Form;

function MeetingForm({ contacts, onCreateContact }: { contacts: SelectProps['options']; onCreateContact: () => void }) {
  return (
    <Form name="meeting" labelWidth={80} initialData={{ subject: 'TDesign 周会', attendees: [] }}>
      <FormItem label="会议主题" name="subject">
        <Input />
      </FormItem>
      <FormItem label="参会人" name="attendees">
        <Select multiple filterable options={contacts} placeholder="请选择联系人" />
      </FormItem>
      <FormItem style={{ marginLeft: 80 }}>
        <Space>
          <Button theme="default" variant="outline" onClick={onCreateContact}>
            新建联系人
          </Button>
          <Button type="submit" theme="primary">
            预约会议
          </Button>
        </Space>
      </FormItem>
    </Form>
  );
}

function ContactForm() {
  return (
    <Form name="contact" labelWidth={80} initialData={{ name: '李雷', email: 'lilei@example.com' }}>
      <FormItem label="姓名" name="name">
        <Input />
      </FormItem>
      <FormItem label="邮箱" name="email">
        <Input placeholder="用于接收会议邀请" />
      </FormItem>
      <FormItem style={{ marginLeft: 80 }}>
        <Button type="submit" theme="primary">
          创建并添加
        </Button>
      </FormItem>
    </Form>
  );
}

export default function FormProviderExample() {
  const [visible, setVisible] = useState(false);
  const [contacts, setContacts] = useState([
    { label: '贾明', value: 'jiaming@example.com' },
    { label: '张婷', value: 'zhangting@example.com' },
  ]);

  return (
    <Form.Provider
      onFormSubmit={(formName, values, { forms }) => {
        if (formName === 'contact') {
          setContacts((current) => [
            ...current.filter(({ value }) => value !== values.email),
            { label: values.name, value: values.email },
          ]);
          const attendees = forms.meeting.getFieldValue('attendees');
          forms.meeting.setFieldsValue({
            attendees: [...new Set([...attendees, values.email])],
          });
          setVisible(false);
        }
        if (formName === 'meeting') {
          MessagePlugin.success(`已预约：${values.subject}（${values.attendees.length} 位参会人）`);
        }
      }}
    >
      <div style={{ maxWidth: 480 }}>
        <MeetingForm contacts={contacts} onCreateContact={() => setVisible(true)} />
      </div>
      <Dialog header="新建联系人" visible={visible} footer={false} destroyOnClose onClose={() => setVisible(false)}>
        <ContactForm />
      </Dialog>
    </Form.Provider>
  );
}
