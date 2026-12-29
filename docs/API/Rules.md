# Rules (Board Automation / IFTTT) REST API

Each REST rule includes a trigger and an action. The trigger specifies the board event and the action defines what happens next.

[Example](#full-example-issue-2674-workflow) · [#2674](https://github.com/wekan/wekan/issues/2674)

## Summary

| HTTP Method | URL | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/:boardId/rules` | [Board rules](#list-rules) |
| `GET` | `/api/boards/:boardId/rules/:ruleId` | [View rule](#get-one-rule) |
| `POST` | `/api/boards/:boardId/rules` | [Add rule](#add-a-rule) |
| `PUT` | `/api/boards/:boardId/rules/:ruleId` | [Edit rule](#edit-a-rule) |
| `DELETE` | `/api/boards/:boardId/rules/:ruleId` | [Delete rule](#delete-a-rule) |

**Requires Auth** → `Authorization: Bearer TOKEN`

**Board Admin** → `POST`, `PUT`, `DELETE`

## Trigger {#trigger-matching-and-the--wildcard}

Every field must match. An asterisk (*) accepts any value. WeKan fills in missing trigger fields for the given activityType on POST and PUT.

### Activity · `activityType` {#trigger-activitytype-values}

| `activityType` | Event | Parameters |
| :--- | :--- | :--- |
| `createCard` | **Card is created** | `boardId`, `listName`, `userId`, `swimlaneName`, `cardTitle` |
| `moveCard` | **Card moved** | `boardId`, `listName`, `oldListName`, `userId`, `swimlaneName`, `cardTitle` |
| `archivedCard` | **Card is archived** | `boardId`, `userId`, `cardTitle` |
| `addComment` | **Add comment** | `boardId`, `userId`, `cardTitle` |
| `restoredCard` | **Card is unarchived** | `boardId`, `userId`, `cardTitle` |
| `joinMember` | **A member is added** | `boardId`, `username`, `userId` |
| `unjoinMember` | **A member is removed** | `boardId`, `username`, `userId` |
| `joinAssignee` | **An assignee is added** | `boardId`, `username`, `userId` |
| `unjoinAssignee` | **An assignee is removed** | `boardId`, `username`, `userId` |
| `addChecklist` | **A checklist is added** | `boardId`, `checklistName`, `userId` |
| `removeChecklist` | **Remove checklist** | `boardId`, `checklistName`, `userId` |
| `completeChecklist` | **Checklist** · **Completed** | `boardId`, `checklistName`, `userId` |
| `uncompleteChecklist` | **Checklist** · **Made incomplete** | `boardId`, `checklistName`, `userId` |
| `addedChecklistItem` | **Checklist** · **item** · **Added** | `boardId`, `checklistItemName`, `userId` |
| `removedChecklistItem` | **Checklist** · **item** · **Removed** | `boardId`, `checklistItemName`, `userId` |
| `checkedItem` | **Checklist** · **item** · **Checked** | `boardId`, `checklistItemName`, `userId` |
| `uncheckedItem` | **Checklist** · **item** · **Unchecked** | `boardId`, `checklistItemName`, `userId` |
| `addAttachment` | **An attachment is added** | `boardId`, `userId` |
| `deleteAttachment` | **Attachment** · **Removed** | `boardId`, `userId` |
| `addedLabel` | **Any label is added** | `boardId`, `labelId`, `userId` |
| `removedLabel` | **Any label is removed** | `boardId`, `labelId`, `userId` |
| `a-receivedAt` | **When the received date is set or changed** | `boardId`, `userId` |
| `a-startAt` | **When the start date is set or changed** | `boardId`, `userId` |
| `a-dueAt` | **When the due date is set or changed** | `boardId`, `userId` |
| `a-endAt` | **When the end date is set or changed** | `boardId`, `userId` |

Use listName to match the destination list and oldListName to match the source. When leaving a list, set listName to *.

- **Destination** → `{"listName":"Doing","oldListName":"*"}`
- **Source** → `{"oldListName":"Doing","listName":"*"}`

### Scheduled triggers

**Schedule** → `scheduledTrigger` → `scheduleKind`, `days`, `atTime`

- **Due date** → `due`
- **When a card has been in list** → `aging`
- **On a schedule** → `calendar`
- **On the cron schedule (UTC)** → `cron`

### Action · `actionType` {#action-actiontype-values}

`moveCardToTop`, `moveCardToBottom`, `sendEmail`, `setDate`, `updateDate`,
`removeDate`, `setDateRelative`, `archive`, `unarchive`, `setColor`,
`addLabel`, `removeLabel`, `removeAllLabels`, `addMember`, `removeMember`, `addAssignee`,
`removeAssignee`, `checkAll`,
`uncheckAll`, `checkItem`, `uncheckItem`, `addChecklist`, `removeChecklist`,
`addChecklistWithItems`, `addSwimlane`, `createCard`, `copyCard`, `linkCard`, `addComment`, `dispatchBot`,
`markCardComplete`, `markCardIncomplete`, `sortList`, `moveAllCardsInList`.

#### Members

| Action | `actionType` | `username` |
| :--- | :--- | :--- |
| Add member | `addMember` | `someuser` |
| Remove member | `removeMember` | `someuser` |
| Remove all members from the card | `removeMember` | `*` |

#### Assignees

| Action | `actionType` | `username` |
| :--- | :--- | :--- |
| Add | `addAssignee` | `someuser` |
| **Add** → **Creator** | `addAssignee` | `{creator}` |
| **Add** → **Members** | `addAssignee` | `{members}` |
| Remove | `removeAssignee` | `someuser` |
| Remove all assignees from the card | `removeAssignee` | `*` |

**Username** → `someuser`, `{creator}`, `{members}`, `{assignees}`, `{customField:Name}`

**Example**

```json
{"actionType": "addAssignee", "username": "{creator}"}
```

## Board rules {#list-rules}

```shell
curl -H "Authorization: Bearer TOKEN" \
     -X GET \
     http://localhost:3000/api/boards/BOARDID/rules
```

## View rule {#get-one-rule}

```shell
curl -H "Authorization: Bearer TOKEN" \
     -X GET \
     http://localhost:3000/api/boards/BOARDID/rules/RULEID
```

### Result example

```json
{
  "_id": "8gDW2AtwbpNbqSyEw",
  "title": "Remove member when moved away from Doing",
  "enabled": true,
  "trigger": {
    "activityType": "moveCard",
    "listName": "*",
    "oldListName": "Doing",
    "swimlaneName": "*",
    "cardTitle": "*",
    "userId": "*"
  },
  "action": {
    "actionType": "removeMember",
    "username": "someuser"
  }
}
```

## Add rule {#add-a-rule}

```shell
curl -H "Authorization: Bearer TOKEN" \
     -H "Content-type: application/json" \
     -X POST \
     http://localhost:3000/api/boards/BOARDID/rules \
     -d '{
           "title": "Add member when moved to Doing",
           "trigger": { "activityType": "moveCard", "listName": "Doing" },
           "action":  { "actionType": "addMember", "username": "someuser" }
         }'
```

### Example {#full-example-issue-2674-workflow}

The first rule adds a member when a card enters Doing. The second removes that member when the card leaves Doing.

```shell
# Rule 1: card moved TO "Doing" -> add member
curl -H "Authorization: Bearer TOKEN" -H "Content-type: application/json" -X POST \
     http://localhost:3000/api/boards/BOARDID/rules \
     -d '{ "title": "Add member on move to Doing",
           "trigger": { "activityType": "moveCard", "listName": "Doing" },
           "action":  { "actionType": "addMember", "username": "someuser" } }'

# Rule 2: card moved AWAY FROM "Doing" -> remove member
curl -H "Authorization: Bearer TOKEN" -H "Content-type: application/json" -X POST \
     http://localhost:3000/api/boards/BOARDID/rules \
     -d '{ "title": "Remove member on move from Doing",
           "trigger": { "activityType": "moveCard", "oldListName": "Doing" },
           "action":  { "actionType": "removeMember", "username": "someuser" } }'
```

| Rule | Trigger | `*` |
| :--- | :--- | :--- |
| 1 | `listName` → `Doing` | `oldListName`, `userId`, `swimlaneName`, `cardTitle` |
| 2 | `oldListName` → `Doing` | `listName`, `userId`, `swimlaneName`, `cardTitle` |

## Edit rule {#edit-a-rule}

PUT updates the supplied fields. If you include activityType, omitted matching fields default to the wildcard.

- **Request body** → `title`, `enabled`, `trigger`, `action`
- **Example** → `{"trigger": {"activityType": "moveCard", "listName": "Doing"}}`
- **Result** → `oldListName`, `userId`, `swimlaneName`, `cardTitle` → `"*"`

```shell
curl -H "Authorization: Bearer TOKEN" \
     -H "Content-type: application/json" \
     -X PUT \
     http://localhost:3000/api/boards/BOARDID/rules/RULEID \
     -d '{ "action": { "actionType": "removeMember", "username": "*" } }'
```

### Enable or disable this rule {#pause-and-resume-a-rule}

Disabling a rule keeps its trigger and action. GET returns the current enabled value.

- **Disabled** → `{"enabled": false}`
- **Enabled** → `{"enabled": true}`

```shell
curl -H "Authorization: Bearer TOKEN" \
     -H "Content-type: application/json" \
     -X PUT \
     http://localhost:3000/api/boards/BOARDID/rules/RULEID \
     -d '{ "enabled": false }'
```

## Delete rule {#delete-a-rule}

Deleting a rule keeps triggers and actions that other rules still use.

```shell
curl -H "Authorization: Bearer TOKEN" \
     -X DELETE \
     http://localhost:3000/api/boards/BOARDID/rules/RULEID
```

## Python · `api.py` {#python-cli-apipy}

```shell
python3 api.py listrules BOARDID
python3 api.py getrule BOARDID RULEID
python3 api.py addrule BOARDID 'TITLE' 'TRIGGER_JSON' 'ACTION_JSON'
python3 api.py editrule BOARDID RULEID 'PATCH_JSON'
python3 api.py removerule BOARDID RULEID

# Issue #2674: remove a user from the card when it is moved away from a list
python3 api.py addrule BOARDID 'Remove member on move from Doing' \
  '{"activityType":"moveCard","oldListName":"Doing"}' \
  '{"actionType":"removeMember","username":"someuser"}'
```
