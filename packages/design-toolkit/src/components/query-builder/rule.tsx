// __private-exports
/*
 * Copyright 2026 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */
'use client';

import 'client-only';
import { memo, type ReactElement, useContext } from 'react';
import {
  type Path,
  type RuleProps,
  TestID,
  useRule,
  useStopEventPropagation,
} from 'react-querybuilder';
import { Lines } from '../lines';
import styles from './styles.module.css';
import type { QueryBuilderContextType } from './types';

/** Renders connecting lines between rules in a query builder */
const QueryBuilderLines = memo(function QueryBuilderLines({
  path,
  props,
  context,
}: {
  path: Path;
  props: RuleProps;
  context: QueryBuilderContextType;
}) {
  const isLastRule = path[0] === props.schema.getQuery()?.rules.length - 1;
  const line = isLastRule ? 'last' : 'branch';

  return (
    <Lines
      variant={line}
      size='small'
      isVisible={context.showRuleLines}
      className={styles.ruleLines}
    />
  );
});

/**
 * Rule - Individual rule component with field, operator, and value
 *
 * Renders the field selector, operator selector, value editor, and action buttons.
 *
 * @example
 * ```tsx
 * <Rule
 *   rule={{ field: 'name', operator: 'equals', value: 'John' }}
 *   path={[0]}
 *   schema={queryBuilderSchema}
 * />
 * ```
 *
 * @param props - RuleProps from react-querybuilder.
 * @returns The rendered Rule component with all selectors and actions.
 */
export function Rule(props: RuleProps): ReactElement {
  const rule = useRule(props);
  const context: QueryBuilderContextType = useContext(props.context);

  const {
    classNames,
    disabled,
    operators,
    outerClassName,
    rule: { field, operator, value, valueSource },
    schema: {
      controls: {
        fieldSelector: FieldSelectorControlElement,
        operatorSelector: OperatorSelectorControlElement,
        valueSourceSelector: ValueSourceSelectorControlElement,
        valueEditor: ValueEditorControlElement,
        cloneRuleAction: CloneRuleActionControlElement,
        lockRuleAction: LockRuleActionControlElement,
        removeRuleAction: RemoveRuleActionControlElement,
      },
      fields,
      listsAsArrays,
      parseNumbers,
      showCloneButtons,
      showLockButtons,
    },
    fieldData,
    generateOnChangeHandler,
    inputType,
    parentDisabled,
    path,
    translations,
    valueEditorType,
    valueEditorSeparator,
    values,
    valueSources,
    valueSourceOptions,
    validationResult,
  } = rule;

  const cloneRule = useStopEventPropagation(rule.cloneRule);
  const toggleLockRule = useStopEventPropagation(rule.toggleLockRule);
  const removeRule = useStopEventPropagation(rule.removeRule);

  const coreRuleProps = {
    context,
    disabled,
    level: path.length,
    path,
    schema: rule.schema,
    validation: validationResult,
  };
  const renderValueSources =
    !['null', 'notNull'].includes(operator) && valueSources.length > 1;

  return (
    <>
      {context.showRuleLines && (
        <QueryBuilderLines path={path} props={props} context={context} />
      )}
      <div className={outerClassName}>
        <FieldSelectorControlElement
          testID={TestID.fields}
          options={fields}
          title={translations.fields.title}
          value={field}
          operator={operator}
          className={classNames.fields}
          handleOnChange={generateOnChangeHandler('field')}
          rule={rule.rule}
          {...coreRuleProps}
        />
        <OperatorSelectorControlElement
          testID={TestID.operators}
          field={field}
          fieldData={rule.fieldData}
          title={rule.translations.operators.title}
          options={operators}
          value={operator}
          className={rule.classNames.operators}
          handleOnChange={rule.generateOnChangeHandler('operator')}
          rule={rule.rule}
          {...coreRuleProps}
        />
        <ValueEditorControlElement
          testID={TestID.valueEditor}
          field={field}
          fieldData={fieldData}
          title={translations.value.title}
          operator={operator}
          value={value}
          valueSource={valueSource ?? 'value'}
          type={valueEditorType}
          inputType={inputType}
          values={values}
          listsAsArrays={listsAsArrays}
          parseNumbers={parseNumbers}
          separator={valueEditorSeparator}
          className={rule.classNames.value}
          handleOnChange={generateOnChangeHandler('value')}
          rule={rule.rule}
          {...coreRuleProps}
        />
        {renderValueSources && (
          <ValueSourceSelectorControlElement
            testID={TestID.valueSourceSelector}
            field={field}
            fieldData={fieldData}
            title={translations.valueSourceSelector.title}
            options={valueSourceOptions}
            value={valueSource ?? 'value'}
            className={classNames.valueSource}
            handleOnChange={generateOnChangeHandler('valueSource')}
            rule={rule.rule}
            {...coreRuleProps}
          />
        )}
      </div>
      <div className={outerClassName}>
        <RemoveRuleActionControlElement
          testID={TestID.removeRule}
          label={translations.removeRule.label ?? 'remove'}
          title={translations.removeRule.title ?? 'remove'}
          className={classNames.removeRule}
          handleOnClick={removeRule}
          ruleOrGroup={rule.rule}
          {...coreRuleProps}
        />
        {showCloneButtons && (
          <CloneRuleActionControlElement
            testID={TestID.cloneRule}
            label={translations.cloneRule.label ?? 'clone'}
            title={translations.cloneRule.title ?? 'clone'}
            className={classNames.cloneRule}
            handleOnClick={cloneRule}
            ruleOrGroup={rule.rule}
            {...coreRuleProps}
          />
        )}
        {showLockButtons && (
          <LockRuleActionControlElement
            testID={TestID.lockRule}
            label={translations.lockRule.label ?? 'lock'}
            title={translations.lockRule.title ?? 'lock'}
            className={classNames.lockRule}
            handleOnClick={toggleLockRule}
            disabledTranslation={
              parentDisabled ? undefined : translations.lockRuleDisabled
            }
            ruleOrGroup={rule.rule}
            {...coreRuleProps}
          />
        )}
      </div>
    </>
  );
}
