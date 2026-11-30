import React, { useState } from 'react';
import TodoItem from './TodoItem';

interface Todo {
  id: number;
  text: string;
  completed: boolean;
  parentId: number | null;
  children: number[];
}

const addChildToParent = (todos: Todo[], parentId: number, childId: number): Todo[] =>
  todos.map(todo =>
    todo.id === parentId ? { ...todo, children: [...todo.children, childId] } : todo
  );

const removeChildFromParent = (todos: Todo[], parentId: number, childId: number): Todo[] =>
  todos.map(todo =>
    todo.id === parentId
      ? { ...todo, children: todo.children.filter(id => id !== childId) }
      : todo
  );

const getDescendantIds = (parentId: number, todos: Todo[]): number[] =>
  todos
    .filter(t => t.parentId === parentId)
    .flatMap(child => [child.id, ...getDescendantIds(child.id, todos)]);

const removeTodoWithDescendants = (todos: Todo[], id: number): Todo[] => {
  const idsToRemove = [id, ...getDescendantIds(id, todos)];
  return todos.filter(todo => !idsToRemove.includes(todo.id));
};

// Flip the todo; unchecking a parent also unchecks its direct children
const toggleTodoAndChildren = (todos: Todo[], todo: Todo): Todo[] =>
  todos.map(t => {
    if (t.id === todo.id) return { ...t, completed: !t.completed };
    if (t.parentId === todo.id && !todo.completed) return { ...t, completed: false };
    return t;
  });

// A parent is completed exactly when all of its children are
const syncParentCompletion = (todos: Todo[], parentId: number): Todo[] => {
  const parent = todos.find(t => t.id === parentId);
  if (!parent) return todos;
  const allChildrenCompleted = parent.children.every(childId =>
    todos.find(t => t.id === childId)?.completed
  );
  return todos.map(t => (t.id === parentId ? { ...t, completed: allChildrenCompleted } : t));
};

const TodoList: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [inputText, setInputText] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() === '') return;
    
    const newTodo: Todo = {
      id: Date.now(),
      text: inputText,
      completed: false,
      parentId: parentId,
      children: []
    };
    
    setTodos(prevTodos => {
      const withParentLink =
        parentId !== null ? addChildToParent(prevTodos, parentId, newTodo.id) : prevTodos;
      return [...withParentLink, newTodo];
    });
    
    setInputText('');
  };

  const handleToggleTodo = (id: number) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    // Check if all children are completed (if any)
    const canBeToggled = todo.children.length === 0 || 
      todo.children.every(childId => 
        todos.find(t => t.id === childId)?.completed
      );
    
    // Only toggle if it's not a parent task or if all children are completed
    if (!todo.completed || canBeToggled) {
      setTodos(prevTodos => {
        const toggled = toggleTodoAndChildren(prevTodos, todo);
        return todo.parentId !== null ? syncParentCompletion(toggled, todo.parentId) : toggled;
      });
    }
  };

  const handleDeleteTodo = (id: number) => {
    const todoToDelete = todos.find(t => t.id === id);
    if (!todoToDelete) return;
    
    setTodos(prevTodos => {
      const unlinked =
        todoToDelete.parentId !== null
          ? removeChildFromParent(prevTodos, todoToDelete.parentId, id)
          : prevTodos;
      return removeTodoWithDescendants(unlinked, id);
    });
  };
  
  // Add subtask to a specific parent
  const handleAddSubtask = (parentId: number) => {
    setParentId(parentId);
    setInputText('');
  };
  
  // Reset parent ID when canceling add subtask
  const handleCancelAddSubtask = () => {
    setParentId(null);
  };

  // Render todos in a hierarchical structure
  const renderTodos = (parentId: number | null = null, level: number = 0) => {
    const filteredTodos = todos.filter(todo => todo.parentId === parentId);
    
    if (filteredTodos.length === 0 && parentId === null) {
      return (
        <p style={{ textAlign: 'center', color: '#888' }}>No tasks yet. Add one above!</p>
      );
    }
    
    return filteredTodos.map(todo => (
      <div key={todo.id} style={{ marginLeft: `${level * 20}px` }}>
        <TodoItem
          id={todo.id}
          text={todo.text}
          completed={todo.completed}
          onToggle={handleToggleTodo}
          onDelete={handleDeleteTodo}
          onAddSubtask={handleAddSubtask}
          hasChildren={todo.children.length > 0}
        />
        {/* Render children recursively */}
        {renderTodos(todo.id, level + 1)}
      </div>
    ));
  };

  return (
    <div className="todo-list" style={{ maxWidth: '500px', margin: '0 auto' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>Todo List</h1>
      
      <form onSubmit={handleAddTodo} style={{ display: 'flex', marginBottom: '20px', flexDirection: 'column' }}>
        {parentId !== null && (
          <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', color: '#555' }}>
              Adding subtask to: {todos.find(t => t.id === parentId)?.text}
            </span>
            <button 
              type="button" 
              onClick={handleCancelAddSubtask}
              style={{
                marginLeft: '8px',
                padding: '2px 6px',
                fontSize: '12px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        )}
        
        <div style={{ display: 'flex' }}>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={parentId === null ? "Add a new task..." : "Add a new subtask..."}
            style={{
              flex: 1,
              padding: '8px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '4px 0 0 4px'
            }}
          />
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              backgroundColor: '#4caf50',
              color: 'white',
              border: 'none',
              borderRadius: '0 4px 4px 0',
              cursor: 'pointer'
            }}
          >
            Add
          </button>
        </div>
      </form>
      
      <div className="todos-container">
        {renderTodos()}
      </div>
    </div>
  );
};

export default TodoList; 