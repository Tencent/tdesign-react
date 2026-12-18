import React from 'react';
import { describe, expect, it, render } from '@tdesign/internal-tests';

import Col from '../Col';
import Row from '../Row';

const prefix = 't';
const rowName = `${prefix}-row`;
const colName = `${prefix}-col`;

const TEXT = 'tdesign-mobile-react';

describe('Layout', () => {
  describe('scenarios', () => {
    it('should work with multiple columns', () => {
      const { container } = render(
        <Row gutter={16}>
          <Col span={8}>Col-8</Col>
          <Col span={8} offset={8}>
            Col-8-offset-8
          </Col>
        </Row>,
      );

      const cols = container.querySelectorAll(`.${colName}`);
      expect(cols).toHaveLength(2);
      expect(cols[0]).toHaveClass(`${colName}--8`);
      expect(cols[1]).toHaveClass(`${colName}--8`);
      expect(cols[1]).toHaveClass(`${colName}--offset-8`);
    });

    it('should handle nested rows and columns', () => {
      const { container } = render(
        <Row gutter={20}>
          <Col span={12}>
            <Row gutter={10}>
              <Col span={6}>Nested</Col>
              <Col span={6}>Col</Col>
            </Row>
          </Col>
          <Col span={12}>Right</Col>
        </Row>,
      );

      const rows = container.querySelectorAll(`.${rowName}`);
      expect(rows).toHaveLength(2);

      const cols = container.querySelectorAll(`.${colName}`);
      expect(cols).toHaveLength(4);
    });
  });
});

describe('Row', () => {
  describe('props', () => {
    it('gutter[string/number]', () => {
      const { container } = render(
        <Row gutter={100}>
          <Col />
        </Row>,
      );
      expect(container.firstChild).toHaveStyle('margin-right: -50px; margin-left: -50px;');
      expect(container.firstChild).toHaveClass(rowName);

      const { container: stringContainer } = render(
        <Row gutter="40">
          <Col />
        </Row>,
      );
      expect(stringContainer.firstChild).toHaveStyle('margin-right: -20px; margin-left: -20px;');
    });

    it('gutter[string/number] with zero value', () => {
      const { container } = render(
        <Row gutter={0}>
          <Col />
        </Row>,
      );
      expect(container.firstChild).not.toHaveStyle('margin-right: -0px');
      expect(container.firstChild).toHaveClass(rowName);

      const { container: stringContainer } = render(
        <Row gutter="0">
          <Col />
        </Row>,
      );
      expect(stringContainer.firstChild).toHaveStyle('margin-right: 0px; margin-left: 0px;');
      expect(stringContainer.firstChild).toHaveClass(rowName);
    });

    it('className[string]', () => {
      const { container } = render(
        <Row className="custom-row">
          <Col />
        </Row>,
      );
      expect(container.firstChild).toHaveClass(rowName);
      expect(container.firstChild).toHaveClass('custom-row');
    });

    it('style[CSSProperties]', () => {
      const { container } = render(
        <Row style={{ backgroundColor: 'red' }}>
          <Col />
        </Row>,
      );
      expect(container.firstChild).toHaveStyle('background-color: rgb(255, 0, 0)');
    });
  });
});

describe('Col', () => {
  describe('props', () => {
    it('offset[string/number]', () => {
      const { container } = render(
        <Row gutter={100}>
          <Col span={2} offset={1} />
        </Row>,
      );
      const col = container.querySelector(`.${colName}--offset-1`);
      expect(col).not.toBeNull();
      expect(col).toHaveClass(`${colName}--2`);

      const { container: stringContainer } = render(
        <Row gutter={100}>
          <Col span={2} offset="1" />
        </Row>,
      );
      const stringCol = stringContainer.querySelector(`.${colName}--offset-1`);
      expect(stringCol).not.toBeNull();
      expect(stringCol).toHaveClass(`${colName}--2`);
    });

    it('span[string/number]', () => {
      const { container } = render(
        <Row gutter={100}>
          <Col span={2}>{TEXT}</Col>
        </Row>,
      );

      const col = container.querySelector(`.${colName}--2`);
      expect(col).not.toBeNull();
      expect(container.querySelector(`.${colName}--2`).textContent).toBe(TEXT);

      const { container: stringContainer } = render(
        <Row gutter={100}>
          <Col span="2">{TEXT}</Col>
        </Row>,
      );
      const stringCol = stringContainer.querySelector(`.${colName}--2`);
      expect(stringCol).not.toBeNull();
      expect(stringCol.textContent).toBe(TEXT);
    });

    it('className[string]', () => {
      const { container } = render(
        <Row>
          <Col className="custom-col" span={2} />
        </Row>,
      );
      const col = container.querySelector('.custom-col');
      expect(col).toHaveClass(`${colName}--2`);
    });

    it('style[CSSProperties]', () => {
      const { container } = render(
        <Row>
          <Col style={{ color: 'blue' }} span={2} />
        </Row>,
      );
      const col = container.querySelector(`.${colName}--2`);
      expect(col).toHaveStyle('color: rgb(0, 0, 255)');
    });

    it('gutter[string/number] - should apply padding with gutter', () => {
      const { container } = render(
        <Row gutter={20}>
          <Col span={2} />
        </Row>,
      );
      const col = container.querySelector(`.${colName}--2`);
      expect(col).toHaveStyle('padding-right: 10px');
      expect(col).toHaveStyle('padding-left: 10px');

      const { container: stringContainer } = render(
        <Row gutter="20">
          <Col span={2} />
        </Row>,
      );
      const stringCol = stringContainer.querySelector(`.${colName}--2`);
      expect(stringCol).toHaveStyle('padding-right: 10px');
      expect(stringCol).toHaveStyle('padding-left: 10px');
    });

    it('gutter[string/number] - should not apply padding when gutter is not provided', () => {
      const { container } = render(
        <Row>
          <Col span={2} />
        </Row>,
      );
      const col = container.querySelector(`.${colName}--2`);
      expect(col).not.toHaveStyle('padding-right: 0px');
    });
  });

  describe('scenarios', () => {
    it('should handle zero values', () => {
      const { container } = render(
        <Row>
          <Col span={0} offset={0} />
        </Row>,
      );
      expect(container.querySelector(`.${colName}--0`)).not.toBeNull();
      expect(container.querySelector(`.${colName}--offset-0`)).not.toBeNull();
    });

    it('should handle negative offset', () => {
      const { container } = render(
        <Row>
          <Col span={2} offset={-1} />
        </Row>,
      );
      const col = container.querySelector(`.${colName}--offset--1`);
      expect(col).toBeNull();
    });
  });
});
